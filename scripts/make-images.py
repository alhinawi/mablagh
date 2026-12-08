#!/usr/bin/env python3
# scripts/make-images.py — يولّد صورة المشاركة (og.png) وأيقونة آيفون
from PIL import Image, ImageDraw, ImageFont

AR = '/usr/share/fonts/truetype/noto/NotoSansArabic-{}.ttf'
LATIN = '/usr/share/fonts/truetype/liberation/LiberationSans-{}.ttf'
PAPER = (247, 245, 239)
INK = (18, 33, 27)
ACCENT = (15, 81, 50)
LINE = (227, 222, 209)
WHITE = (255, 255, 255)


def ar(weight, size):
    return ImageFont.truetype(AR.format(weight), size)


def latin(weight, size):
    return ImageFont.truetype(LATIN.format(weight), size)


def rtl(draw, xy, text, font, fill, anchor='ra'):
    draw.text(xy, text, font=font, fill=fill, direction='rtl', language='ar', anchor=anchor)


def rounded(draw, box, radius, fill=None, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def make_og(path):
    W, H = 1200, 630
    img = Image.new('RGB', (W, H), PAPER)
    d = ImageDraw.Draw(img)
    margin = 72

    # شريط أخضر رفيع على الحرف
    d.rectangle([W - 10, 0, W, H], fill=ACCENT)

    # شارة الاسم
    pill_font = ar('Bold', 34)
    tw = d.textlength('تفقيط', font=pill_font, direction='rtl', language='ar')
    rounded(d, [W - margin - tw - 48, 58, W - margin, 58 + 66], 33, fill=ACCENT)
    rtl(d, (W - margin - 24, 91), 'تفقيط', pill_font, WHITE, anchor='rm')

    # العنوان
    rtl(d, (W - margin, 150), 'المبلغ بالحروف العربية', ar('Bold', 82), INK)
    rtl(d, (W - margin, 268), 'للشيك والفاتورة، بالقواعد النحوية الصحيحة', ar('Regular', 38), (90, 105, 98))

    # كارت المثال
    top = 348
    rounded(d, [margin, top, W - margin, top + 190], 30, fill=WHITE, outline=LINE, width=2)
    d.text((margin + 48, top + 44), '1,250.50', font=latin('Bold', 64), fill=INK)
    rtl(d, (W - margin - 48, top + 62), 'ألف ومئتان وخمسون جنيهاً', ar('SemiBold', 44), ACCENT)
    rtl(d, (W - margin - 48, top + 124), 'وخمسون قرشاً', ar('SemiBold', 44), ACCENT)

    # العنوان السفلي
    d.text((margin + 2, H - 76), 'mablagh.pages.dev', font=latin('Regular', 32), fill=(140, 150, 144))

    img.save(path, optimize=True)
    print('og.png', img.size)


def make_icon(path, size=180):
    scale = 8
    s = size * scale
    img = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = int(s * 0.22)
    rounded(d, [0, 0, s - 1, s - 1], r, fill=ACCENT)
    # خطين زي الشيك
    d.rounded_rectangle([int(s * .24), int(s * .38), int(s * .60), int(s * .44)], radius=s // 40, fill=WHITE)
    d.rounded_rectangle([int(s * .24), int(s * .56), int(s * .78), int(s * .62)], radius=s // 40, fill=(255, 255, 255, 165))
    d.ellipse([int(s * .69), int(s * .34), int(s * .81), int(s * .46)], fill=(255, 255, 255, 220))
    img = img.resize((size, size), Image.LANCZOS)
    img.save(path, optimize=True)
    print('apple-touch-icon.png', img.size)


if __name__ == '__main__':
    import sys
    base = sys.argv[1] if len(sys.argv) > 1 else '.'
    make_og(f'{base}/og.png')
    make_icon(f'{base}/apple-touch-icon.png')
