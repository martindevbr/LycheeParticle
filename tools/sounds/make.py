# Makes sounds.mp3, ambience.mp3 and samples_table.js from public-domain recordings: soft, short, of one loudness.
import sys,os,glob,json,re; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from lib import *
from scipy.signal import butter,sosfilt,sosfiltfilt
OLD=sys.argv[1]; OUT=sys.argv[2]; os.makedirs(OUT,exist_ok=True)
allf={}
for p in glob.glob('x/**/*.*',recursive=True)+glob.glob('dl/*.*'):
    b=os.path.basename(p)
    if '__MACOSX' in p or b.startswith('._') or not re.search(r'\.(ogg|wav|flac|mp3)$',b): continue
    allf.setdefault(b,[]).append(p)
def F(n,pack=''): return next(p for p in allf[n] if pack in p.replace('\\','/'))
old=read(OLD+'/sounds.mp3'); oldl=read(OLD+'/ambience.mp3')
tab=open(OLD+'/samples_table.js',encoding='utf-8').read(); get=lambda k:json.loads(re.search(r'\b'+k+r': (\[\[.*?\]\]),',tab).group(1))
def soft(x,length,lp,hp=60,rise=0.004,level=0.11,pre=0.012,keep=False):
    i=max(0,onset(x,0.05)-int(pre*R)) if not keep else 0
    y=x[i:i+int(length*R)].copy(); y=np.pad(y,(0,max(0,int(0.05*R)-len(y))))
    y=np.concatenate([np.zeros(300),y]); y=sosfilt(butter(2,hp,'high',fs=R,output='sos'),y); y=sosfilt(butter(3,lp,'low',fs=R,output='sos'),y)[300:]
    n=int(rise*R); y[:n]*=np.sin(np.linspace(0,np.pi/2,n))**2; e=min(len(y)//2,int(max(0.05,length*0.35)*R)); y[-e:]*=np.cos(np.linspace(0,np.pi/2,e))**2
    w=int(0.05*R); r=np.sqrt(mean(y*y,w).max()+1e-12); y*=level/r
    return 0.55*np.tanh(y/0.55)      # a peak is rounded, never cut
r=lambda a,n,s='%02d':[a%(s%k) for k in n]
S={ # name: (files or takes, seconds, low-pass, more)
 'dig_wood':(['wood_hit_05.ogg','wood_hit_07.ogg','wood_hit_08.ogg','wood_hit_09.ogg','wooden_01.ogg'],.20,1900,dict(rise=.003)),
 'break_wood':(['wooden_02.ogg','wooden_03.ogg','sfx100v2_footstep_wood_04.ogg','wood_falling_04.ogg'],.38,2300,{}),
 'place_wood':(['wood_close_02.ogg','wooded_box_open.ogg','sfx100v2_footstep_wood_03.ogg'],.26,1900,{}),
 'step_wood':(r('footstep%s.ogg',[4,5,6,9])+['sfx100v2_footstep_wood_02.ogg'],.2,1500,dict(rise=.006)),
 'step_earth':(r('Corsica_S-Walking_on_snow_covered_gravel_%s.flac',[1,4,5,9,8]),.26,1100,dict(rise=.012)),
 'step_stone':(r('footstep%s.ogg',[0,1,2,7,8]),.2,2000,dict(rise=.005)),
 'step_sand':(r('Fantozzi-Sand%s.ogg',['L1','L2','L3','R1','R3'],'%s'),.28,2100,dict(rise=.014)),
 'step_snow':(r('Corsica_S-Walking_on_snow_covered_gravel_and_ice_%s.flac',[1,2,3,5,7]),.36,2600,dict(rise=.014)),
 'step_water':(r('sfx100v2_footstep_wet_%s.ogg',[1,2,3]),.28,1700,dict(rise=.014)),
 'dig_earth':(r('Corsica_S-Walking_on_snow_covered_gravel_%s.flac',[2,3,6,7]),.24,1300,dict(rise=.008)),
 'break_earth':(['gravel.ogg','Corsica_S-Walking_on_snow_covered_gravel_10.flac','Corsica_S-Walking_on_snow_covered_gravel_12.flac'],.42,1500,dict(rise=.01)),
 'place_earth':(r('Corsica_S-Walking_on_snow_covered_gravel_%s.flac',[11,13,14]),.26,1000,dict(rise=.008)),
 'dig_stone':(['stone01.ogg','qubodupImpactStone.ogg','item_stone_01.ogg','bfh1_rock_falling_02.ogg'],.2,2100,dict(rise=.003)),
 'break_stone':(['bfh1_rock_falling_01.ogg','bfh1_rock_breaking_01.ogg','stones_02.ogg'],.55,2300,{}),
 'place_stone':(['stone01.ogg','qubodupImpactStone.ogg','slam_03.ogg'],.24,1500,{}),
 'dig_snow':(r('Corsica_S-Walking_on_snow_covered_gravel_and_ice_%s.flac',[4,6,9,10]),.28,2400,dict(rise=.01)),
 'dig_metal':(['bfh1_metal_hit_05.ogg','bfh1_metal_hit_02.ogg','metal_hit_03.ogg'],.3,2300,{}),
 'dig_glass':(['bfh1_glass_hit_01.ogg','bfh1_glass_hit_02.ogg'],.22,2600,{}),
 'break_glass':(['bfh1_glass_breaking_01.ogg','bfh1_glass_breaking_03.ogg','bfh1_glass_breaking_04.ogg'],.6,3000,dict(rise=.008)),
 'door_open':(['qubodup-DoorOpen05.ogg','qubodup-DoorOpen08.ogg','doorOpen_1.ogg'],.8,2400,dict(rise=.008)),
 'door_shut':(['doorClose_4.ogg','door_close_03.ogg','qubodup-DoorClose08.ogg'],.5,1500,{}),
 'open':(['wooded_box_open.ogg','qubodup-DoorOpen05.ogg'],.4,2000,{}), 'close':(['wood_close_01.ogg','qubodup-DoorClose04.ogg'],.35,1500,{}),
 'swing':(['cloth2.ogg','cloth4.ogg','cloth1.ogg'],.24,1500,dict(rise=.03)), 'pick':(['handleSmallLeather.ogg','cloth4.ogg','bookPlace3.ogg'],.22,1900,dict(rise=.008)),
 'hit':(['qubodupImpactMeat02.ogg','bfh1_hit_06.ogg','hit_04.ogg'],.25,1500,{}), 'foe_hit':(['bfh1_hit_07.ogg','bfh1_hit_08.ogg','qubodupImpactMeat02.ogg'],.25,1300,{}),
 'land':(['dropLeather.ogg','bookPlace1.ogg','bfh1_hit_07.ogg'],.28,900,dict(rise=.008)),
 'splash':(['splash1_0.wav','splash2_0.wav','splash_02.ogg@water-splash'],1.0,2100,dict(rise=.02)),
 'eat':(['bookPlace2.ogg','leaves01.ogg','leaves02.ogg'],.4,1900,dict(rise=.012)),
 'creak':(['creak1.ogg','creak2.ogg','creak3.ogg'],.8,1700,dict(rise=.03)),
 'snap':(['wood_breaking_01.ogg','bfh1_wood_falling_01.ogg','wood_falling_01.ogg'],.5,2100,{}),
 'fell':([('chop-tree-fall.ogg',0,2.6),'impactwood05.mp3.flac','impactwood03.mp3.flac'],2.4,1900,dict(rise=.02)),
 'craft':(['wood_hit_07.ogg','item_wood_02.ogg','wooden_03.ogg'],.4,2000,{}),
 'foe':(['zombie-1.wav','zombie-17.wav','zombie-18.wav','zombie-20.wav','zombie-22.wav'],1.4,1500,dict(rise=.05)),
 'foe_die':(['zombie-16.wav','zombie-21.wav','zombie-9.wav'],1.5,1500,dict(rise=.03)),
 'thunder':([('sfx100v2_thunder_01.ogg',0,5.2)],5.2,900,dict(rise=.15)),
}
takes={}
for k,(files,L,lp,more) in S.items():
    takes[k]=[]
    for f in files:
        if isinstance(f,tuple): x=read(F(f[0]),f[1],f[2])
        else: n,_,pk=f.partition('@'); x=read(F(n,pk))
        takes[k].append(soft(x,L,lp,**more))
sw=read(F('swim.wav')); m=0      # one stroke under water, in three shapes
for k,(a,n) in enumerate([(0,.85),(.5,.8),(1.0,.85)]): takes.setdefault('swim',[]).append(soft(sw[int(a*R):],n,750,rise=.16,keep=True))
for k,lp in dict(drink=1800,hurt=2200,die=1800,bow=2200,sneeze=3000,boom=900).items():      # of the old ones, without what was sharp
    for at,n in get(k): takes.setdefault(k,[]).append(soft(old[int(at*R):int((at+n)*R)],n,lp,rise=.012))
tape=[np.zeros(int(.1*R))]; at=len(tape[0]); T={}
for k,l in takes.items():
    for y in l: T.setdefault(k,[]).append([round(at/R,3),round(len(y)/R,3)]); z=np.zeros(int(.12*R)); tape+=[y,z]; at+=len(y)+len(z)
A='x/aus/AustralWaves_CC0_Ambience_Pack/'
def loop(x,n,lp,hp,level):
    f=int(1.5*R); x=sosfiltfilt(butter(2,[hp,lp],'band',fs=R,output='sos'),x); n=int(n*R); y=x[:n].copy(); q=np.linspace(0,np.pi/2,f); y[:f]=x[:f]*np.sin(q)+x[n:n+f]*np.cos(q)
    w=int(.4*R); e=np.sqrt(np.maximum(mean(y*y,w),0)+1e-9); y*=np.clip(np.median(e)*1.5/e,0,1)      # what sticks out goes under
    y*=level/np.sqrt((y*y).mean()+1e-12); return 0.5*np.tanh(y/0.5)
def aus(n,*at): p=glob.glob(A+n+'*')[0]; return lambda k,L:read(p,at[k],L+3)
def was(k): return lambda i,L:np.tile(oldl[int(get(k)[i][0]*R):int(sum(get(k)[i])*R)],4)[:int((L+3)*R)]
B=dict(wind=(aus('08',60,150),1100,70,.05),birds=(was('birds'),4200,900,.035),night=(aus('09',40,120),5200,300,.035),cave=(aus('06',30,110),700,60,.05),rain=(aus('01',60,200),4500,250,.05),
 water=(aus('02',30,120),1700,120,.045),lava=(was('lava'),420,45,.05),under=(aus('06',60,170),300,40,.045),fire=(aus('07',30,100),3800,180,.045))
amb=[np.zeros(int(.3*R))]; at=len(amb[0]); LO={}
for k,(src,lp,hp,lv) in B.items():
    for i,L in enumerate((11.0,8.7) if k not in('birds','lava') else (8.0,6.7)):
        x=src(i,L); y=loop(x,L-(0 if len(x)>(L+1.6)*R else 2),lp,hp,lv); LO.setdefault(k,[]).append([round(at/R,3),round(len(y)/R,3)]); tail=y[:int(.3*R)]; amb+=[y,tail]; at+=len(y)+len(tail)
def write(name,x,q):
    import subprocess; subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','1','-i','-','-b:a',q,OUT+'/'+name],input=x.astype(np.float32).tobytes(),check=True)
write('sounds.mp3',np.concatenate(tape),'96k'); write('ambience.mp3',np.concatenate(amb),'80k')
j=lambda d:'{\n'+''.join(f'  {k}: {json.dumps(v)},\n' for k,v in d.items())+'}'
open(OUT+'/samples_table.js','w',encoding='utf-8',newline='').write('// Where each take lies in sounds.mp3 and ambience.mp3: [start, length] in seconds. Written by the tool that made them.\nexport const TAKES = '+j(T)+';\nexport const LOOPS = '+j(LO)+';\n')
def show(x): d=facts(x); return f"c{d['centre']} h{d['harsh']}" if d else '-'
for k in T: print(k,'NEW',' '.join(show(y) for y in takes[k]),'| OLD',' '.join(show(old[int(a*R):int((a+n)*R)]) for a,n in (get(k) if re.search(r'\b'+k+':',tab) else [])))
