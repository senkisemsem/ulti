"""A lapképek elkészítése: python3 tools/lapok.py <a hungarian-playing-cards tár mappája>  (Pillow kell hozzá, a tár gyökeréből futtatandó)"""
import sys
from PIL import Image
src=sys.argv[1]
S=['heart','leaf','acorn','bell'];R=['seven','eight','nine','ten','unter','ober','king','ace']
for s,a in enumerate(S):
    for r,b in enumerate(R):
        i=Image.open(f'{src}/cards-large/{a}-{b}.png').convert('RGBA');w,h=i.size
        bg=Image.new('RGBA',i.size,'white');bg.alpha_composite(i)
        bg.convert('RGB').crop((9,9,w-9,h-9)).resize((264,433),Image.LANCZOS).save(f'lapok/{s*8+r}.webp',quality=82,method=6)
    i=Image.open(f'{src}/suit-icons/{a}-icon@large.png').convert('RGBA');i=i.crop(i.getbbox());m=max(i.size)
    q=Image.new('RGBA',(m,m));q.paste(i,((m-i.width)//2,(m-i.height)//2));q.resize((80,80),Image.LANCZOS).save(f'lapok/s{s}.webp',quality=88)
# Az ellenfelek arcképe a pakliból: Bözsi a piros ász, Feri a makk felső.
for n,a,box in(('p1','heart-ace',(127,66,239,178)),('p2','acorn-ober',(112,30,250,168))):
    i=Image.open(f'{src}/cards-large/{a}.png').convert('RGBA');bg=Image.new('RGBA',i.size,'white');bg.alpha_composite(i)
    bg.convert('RGB').crop(box).resize((192,192),Image.LANCZOS).save(f'lapok/{n}.webp',quality=86)
