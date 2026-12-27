import base64, hashlib, io, json, re, subprocess
from pathlib import Path
from PIL import Image, ImageDraw

root = Path('incoming')
sheet = Image.new('RGB', (960, 18*94), '#414756')
draw = ImageDraw.Draw(sheet)
count = 0
page = 0
def emit():
    global page
    page += 1
    buf = io.BytesIO()
    sheet.save(buf, 'JPEG', quality=87)
    data = base64.b64encode(buf.getvalue()).decode()
    for start in range(0,len(data),3000):
        print('FrontierSheet',page,data[start:start+3000])
    draw.rectangle((0,0,*sheet.size),fill='#414756')

def blob(path):
    return subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD:'+str(path.relative_to(root))],text=True).strip()

ledgers = root/'docs/frontier-renewal/wataame'
originals = sorted(ledgers.glob('wt-*.json'))
revisions = sorted((ledgers/'revisions').glob('wt-*.json'))
pairs = [p for rev in revisions for p in (ledgers/(rev.stem.split('-v')[0]+'.json'),rev)]
for index,path in enumerate(originals+pairs):
    if index == len(originals) and count:
        emit()
        count=0
    m = json.loads(path.read_text())
    if m['status'] != 'ready':
        continue
    k = m['id']
    assert re.fullmatch(r'wt-[0-9]{6}',k)
    relative = k
    if path.parent != ledgers:
        version = m['revision']
        assert type(version) is int and version>=2
        original = json.loads((ledgers/(k+'.json')).read_text())
        assert original['status']=='ready' and original['sha256']==m['revises']
        relative = f'revisions/{k}-v{version}'
    assert path == ledgers/(relative+'.json')
    assert m['path']=='public/sprites/frontier-quarter/wataame/'+relative+'.png'
    png = root/m['path']
    assert not png.is_symlink() and hashlib.sha256(png.read_bytes()).hexdigest()==m['sha256']
    im = Image.open(png)
    assert im.size==(1254,1254) and im.mode=='RGBA' and m['frameSize']==[627,627]
    assert m['directions']==list('↘↙↖↗') and all(0<=v<=1 for v in m['anchor'])
    x,y = count%2*480,count//2*94
    draw.text((x,y+35),k[-3:]+('v'+str(m['revision']) if path.parent!=ledgers else ''),fill='white')
    frames=set()
    for i in range(4):
        u,v=i%2*627,i//2*627
        f=im.crop((u,v,u+627,v+627))
        assert f.getchannel('A').getextrema()==(0,255)
        frames.add(hashlib.sha256(f.tobytes()).digest())
        f.thumbnail((92,92))
        sheet.paste(f,(x+38+102*i,y),f)
    assert len(frames)==4
    if index<len(originals) or path.parent!=ledgers:
        print('ReadyManifest',json.dumps([m,blob(path),blob(png)],ensure_ascii=True))
    count+=1
    if count==36:
        emit()
        count=0
if count:
    emit()
