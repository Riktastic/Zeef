"""Draws the test pictures and videos in this folder. They are committed, so you only need this to change them.

    pip install numpy opencv-python-headless PyWavelets      (and ffmpeg for the videos)
    python3 test/fixtures/make.py

The c2pa-*.jpg files are original.jpg, signed with the c2pa-python library and its public test certificate.

Everything is drawn here. There is no photo or AI picture among them, so there are no licence questions.
"""

import gzip
import json
import os
import subprocess
import tempfile

import cv2
import numpy as np
import pywt

HERE = os.path.dirname(os.path.abspath(__file__))
SDXL = '101100111110110010010000011110111011000110011110'  # the message that SDXL programs hide


def scene(seed, size=768):
    """A picture with soft shapes and some grain, so that it resembles a photo to the fingerprints."""
    random = np.random.default_rng(seed)
    y, x = np.mgrid[0:size, 0:size] / size
    picture = np.zeros((size, size, 3))
    for _ in range(9):
        cx, cy, r = random.uniform(0, 1), random.uniform(0, 1), random.uniform(0.05, 0.35)
        blob = np.exp(-((((x - cx) ** 2 + (y - cy) ** 2) / r**2) ** 2))
        picture += blob[..., None] * random.uniform(-90, 90, 3)
    picture += 120 + 25 * np.sin(x * random.uniform(4, 14) + y * random.uniform(4, 14))[..., None]
    picture += random.normal(0, 3, picture.shape)
    return picture.clip(8, 247).astype(np.uint8)


def hide_message(bgr, message, scale=36, block=4):
    """The hidden watermark: one bit in the strongest coefficient of every block, in one colour channel."""
    yuv = cv2.cvtColor(bgr, cv2.COLOR_BGR2YUV)
    low, details = pywt.dwt2(yuv[..., 1].astype(float), 'haar')
    number = 0
    for row in range(low.shape[0] // block):
        for column in range(low.shape[1] // block):
            part = low[row * block : (row + 1) * block, column * block : (column + 1) * block]
            place = np.unravel_index(1 + np.argmax(np.abs(part.flatten()[1:])), part.shape)
            bit, value = int(message[number % len(message)]), part[place]
            part[place] = np.sign(value) * (abs(value) // scale + 0.25 + 0.5 * bit) * scale
            number += 1
    yuv[..., 1] = pywt.idwt2((low, details), 'haar').clip(0, 255).astype(np.uint8)
    return cv2.cvtColor(yuv, cv2.COLOR_YUV2BGR)


def add_star(picture, size=48, margin=32):
    """A white four-pointed star in the bottom right corner, half transparent. Our own drawing of such a mark."""
    line = np.abs((np.arange(size * 8) + 0.5) / (size * 4) - 1) ** 0.55
    star = cv2.resize(((line[None] + line[:, None]) < 1).astype('f'), (size, size), interpolation=cv2.INTER_AREA) * 0.5
    out = picture.astype('f')
    corner = out[-margin - size : -margin, -margin - size : -margin]
    corner += (255 - corner) * star[..., None]
    return out.round().astype(np.uint8)


def add_pattern(picture, name, strength=2.0):
    """A pattern of the pattern detector, faintly on top. This imitates an AI picture; it isn't one."""
    folder = os.path.join(HERE, '../../src/vendor/pattern-detector')
    names = [p['name'] for p in json.load(open(f'{folder}/patterns.json'))['patterns']]
    data = np.frombuffer(gzip.open(f'{folder}/patterns.bin').read(), np.int8).reshape(len(names), 3, 512, 512)
    luma = cv2.resize(data[names.index(name), 0].astype('f'), picture.shape[1::-1], interpolation=cv2.INTER_CUBIC)
    return (picture + (strength * luma / luma.std())[..., None]).round().clip(0, 255).astype(np.uint8)


def save(name, picture, quality=80):
    cv2.imwrite(os.path.join(HERE, name), picture, [cv2.IMWRITE_JPEG_QUALITY, quality])


def video(name, star):
    """Three seconds of a slowly moving scene."""
    big = scene(5, 900)
    with tempfile.TemporaryDirectory() as folder:
        for i in range(30):
            frame = big[i : i + 480, i * 2 : i * 2 + 640]
            cv2.imwrite(f'{folder}/{i:03d}.png', add_star(frame, 40, 24) if star else frame)
        subprocess.run(
            [
                'ffmpeg',
                '-y',
                '-loglevel',
                'error',
                '-framerate',
                '10',
                '-i',
                f'{folder}/%03d.png',
                '-c:v',
                'libvpx',
                '-b:v',
                '600k',
                '-pix_fmt',
                'yuv420p',
                os.path.join(HERE, name),
            ],
            check=True,
        )


def tiny_text_model():
    """A stand-in for the large text model, with the same inputs and output: only the word "robotword" sounds like AI to it."""
    from onnx import TensorProto, helper, numpy_helper, save_model

    vocab = {'<unk>': 0, 'robotword': 1}
    tokenizer = {
        'version': '1.0',
        'truncation': None,
        'padding': None,
        'added_tokens': [],
        'normalizer': {'type': 'Lowercase'},
        'pre_tokenizer': {'type': 'Whitespace'},
        'post_processor': None,
        'decoder': None,
        'model': {'type': 'WordLevel', 'vocab': vocab, 'unk_token': '<unk>'},
    }
    json.dump(tokenizer, open(os.path.join(HERE, 'tiny-tokenizer.json'), 'w'))
    whole = lambda name: helper.make_tensor_value_info(name, TensorProto.INT64, ['batch', 'length'])
    table = np.zeros(1000, np.float32)  # the points for every word; large enough to test text/outline.js
    table[1] = 1
    graph = helper.make_graph(
        [
            helper.make_node('Gather', ['table', 'input_ids'], ['points']),
            helper.make_node('Cast', ['attention_mask'], ['mask'], to=TensorProto.FLOAT),
            helper.make_node('Mul', ['points', 'mask'], ['used']),
            helper.make_node('ReduceSum', ['used', 'axis'], ['count'], keepdims=1),
            helper.make_node('Sub', ['count', 'five'], ['logits']),
        ],
        'tiny',
        [whole('input_ids'), whole('attention_mask')],
        [helper.make_tensor_value_info('logits', TensorProto.FLOAT, ['batch', 1])],
        [
            numpy_helper.from_array(table, 'table'),
            helper.make_tensor('axis', TensorProto.INT64, [1], [1]),
            helper.make_tensor('five', TensorProto.FLOAT, [], [5.0]),
        ],
    )
    save_model(helper.make_model(graph, opset_imports=[helper.make_opsetid('', 17)], ir_version=8), os.path.join(HERE, 'tiny-model.onnx'))


if __name__ == '__main__':
    tiny_text_model()
    save('hidden-mark.png', hide_message(scene(1, 512), SDXL))
    save('star.jpg', add_star(scene(2)))
    save('clean.png', scene(3, 512))
    save('original.jpg', scene(4), 90)
    save('copy.jpg', cv2.resize(scene(4), (380, 380), interpolation=cv2.INTER_AREA), 55)  # what a site makes of the original
    save('google-pattern.png', add_pattern(scene(6, 640), 'google'))
    save('openai-pattern.png', add_pattern(scene(7, 640), 'openai'))
    video('star.webm', True)
    video('clean.webm', False)
    open(os.path.join(HERE, 'not-a-picture.png'), 'w').write('This is only text.\n')
