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
def soft(x,length,lp,hp=60,rise=0.004,level=0.095,pre=0.012,keep=False):
    i=max(0,onset(x,0.05)-int(pre*R)) if not keep else 0
    y=x[i:i+int(length*R)].copy(); y=np.pad(y,(0,max(0,int(0.05*R)-len(y))))
    y=np.concatenate([np.zeros(300),y]); y=sosfilt(butter(2,hp,'high',fs=R,output='sos'),y); y=sosfilt(butter(1,min(lp,15000),'low',fs=R,output='sos'),y)[300:]      # a gentle slope: soft, but open
    n=int(rise*R); y[:n]*=np.sin(np.linspace(0,np.pi/2,n))**2; e=min(len(y)//2,int(max(0.05,length*0.35)*R)); y[-e:]*=np.cos(np.linspace(0,np.pi/2,e))**2
    w=int(0.05*R); r=np.sqrt(mean(y*y,w).max()+1e-12); y*=level/r
    return 0.55*np.tanh(y/0.55)      # a peak is rounded, never cut
r=lambda a,n,s='%02d':[a%(s%k) for k in n]
FOREST=(1.02,2.13,3.96,5.11,6.97,8.01,8.75,13.64,18.35,20.26); SAND=(32.76,33.31,33.87,34.42,35.54,31.15)
A='AustralWaves'; cut=lambda n,ats,l=.42:[(n,a,l) for a in ats]
FF='11_Footsteps_In_Forest.mp3'; SF='10_Footsteps_On_Sand.mp3'; GR='Corsica_S-Walking_on_snow_covered_gravel_%s.flac'; SN='Corsica_S-Walking_on_snow_covered_gravel_and_ice_%s.flac'
S={ # name: (files or takes, seconds, low-pass, more)
 'dig_wood':(['chop.ogg','wooden_03.ogg','wood_hit_03.ogg','item_wood_02.ogg','wooden_02.ogg'],.22,4200,dict(rise=.002)),
 'break_wood':(['wood_falling_04.ogg','wood_falling_02.ogg','wood_05.ogg','bfh1_wood_falling_01.ogg'],.45,4600,{}),
 'place_wood':(['wood_03.ogg','wood_hit_08.ogg','wooden_02.ogg'],.26,3800,{}),
 'step_wood':(['sfx100v2_footstep_wood_03.ogg','sfx100v2_footstep_wood_04.ogg']+r('footstep%s.ogg',[0,1,8]),.24,5000,dict(rise=.003)),
 'step_grass':(cut(FF,FOREST[:5]),.34,3600,dict(rise=.02,hp=250,level=.07,keep=True)),
 'step_leaves':(cut(FF,FOREST[5:])+['leaves01.ogg','leaves02.ogg'],.4,6500,dict(rise=.015,hp=200,level=.085)),
 'step_mud':(['mud02.ogg']+r('sfx100v2_footstep_wet_%s.ogg',[1,3]),.3,3200,dict(rise=.01)),
 'step_gravel':(r(GR,[2,3,6,7])+['gravel.ogg'],.4,9000,dict(rise=.006)),
 'step_earth':(r(GR,[1,4,5,9,8]),.28,4200,dict(rise=.008)),
 'step_stone':(r('Fantozzi-Stone%s.ogg',['L1','L2','L3','R1','R2'],'%s'),.3,5200,dict(rise=.003)),
 'step_sand':(cut(SF,SAND[:3])+r('Fantozzi-Sand%s.ogg',['L2','R2'],'%s'),.36,5000,dict(rise=.02,hp=200)),
 'step_snow':(r(SN,[1,2,3,5,7]),.42,9000,dict(rise=.01)),
 'step_water':(r('sfx100v2_footstep_wet_%s.ogg',[1,2,3]),.34,4600,dict(rise=.01)),
 'dig_earth':(['gravel.ogg']+r(GR,[2,3,6]),.26,6000,dict(rise=.004)),
 'break_earth':(['gravel.ogg']+r(GR,[10,12]),.45,6000,dict(rise=.006)),
 'place_earth':(r(GR,[11,13,14]),.28,5000,dict(rise=.006)),
 'dig_stone':(['qubodupImpactStone.ogg','bfh1_rock_hit_01.ogg','bfh1_rock_falling_02.ogg','stones_01.ogg'],.22,4600,dict(rise=.002)),
 'break_stone':(['bfh1_rock_falling_01.ogg','bfh1_rock_breaking_01.ogg','stones_02.ogg'],.6,4800,{}),
 'place_stone':(['qubodupImpactStone.ogg','stone01.ogg','bfh1_rock_hit_01.ogg'],.24,3600,{}),
 'dig_snow':(r(SN,[4,6,9,10]),.3,8000,dict(rise=.006)),
 'dig_metal':(['bfh1_metal_hit_05.ogg','bfh1_metal_hit_02.ogg','metal_hit_03.ogg'],.32,4200,{}),
 'dig_glass':(['bfh1_glass_hit_01.ogg','bfh1_glass_hit_02.ogg'],.24,3600,dict(level=.07)),
 'break_glass':(['bfh1_glass_breaking_01.ogg','bfh1_glass_breaking_03.ogg','bfh1_glass_breaking_04.ogg'],.6,3600,dict(level=.07)),
 'door_open':(['qubodup-DoorOpen05.ogg','qubodup-DoorOpen08.ogg','doorOpen_1.ogg'],.85,5000,dict(rise=.006)),
 'door_shut':(['doorClose_4.ogg','qubodup-DoorClose08.ogg','qubodup-DoorClose09.ogg'],.55,4000,{}),
 'open':(['wooded_box_open.ogg','qubodup-DoorOpen05.ogg'],.42,4500,{}), 'close':(['wood_close_01.ogg','wood_close_02.ogg'],.38,4000,{}),
 'swing':(['cloth4.ogg','cloth2.ogg','sfx100v2_air_03.ogg'],.24,2600,dict(rise=.03)), 'pick':(['handleSmallLeather.ogg','cloth4.ogg','bookPlace3.ogg'],.22,5000,dict(rise=.005)),
 'hit':(['qubodupImpactMeat02.ogg','bfh1_hit_06.ogg','bfh1_hit_08.ogg'],.26,3200,{}), 'foe_hit':(['bfh1_hit_08.ogg','qubodupImpactMeat02.ogg','bfh1_hit_06.ogg'],.26,2800,{}),
 'land':(['dropLeather.ogg','bookPlace1.ogg','bookPlace2.ogg'],.28,2600,dict(rise=.005)),
 'splash':(['splash1_0.wav','splash2_0.wav','splash_02.ogg@water-splash'],1.1,6000,dict(rise=.012)),
 'eat':(['bookPlace2.ogg','leaves01.ogg','leaves02.ogg'],.4,3800,dict(rise=.01)),
 'creak':(['creak1.ogg','creak2.ogg','creak3.ogg'],.8,4000,dict(rise=.03)),
 'snap':(['wood_breaking_01.ogg','bfh1_wood_falling_01.ogg','wood_falling_01.ogg'],.55,4800,{}),
 'fell':([('chop-tree-fall.ogg',0,2.6),'impactwood05.mp3.flac','impactwood03.mp3.flac'],2.4,5000,dict(rise=.015)),
 'crash_wood':(['wood_falling_01.ogg','wood_falling_03.ogg','wood_falling_05.ogg','impactwood05.mp3.flac'],.9,4600,dict(level=.12)),
 'crash_stone':(['bfh1_rock_falling_01.ogg','bfh1_falling_01.ogg','bfh1_falling_04.ogg','stones_02.ogg'],1.1,4200,dict(level=.13)),
 'craft':(['wood_hit_03.ogg','item_wood_02.ogg','wooden_03.ogg'],.4,4200,{}),
 'foe':(['zombie-1.wav','zombie-17.wav','zombie-18.wav','zombie-20.wav','zombie-22.wav'],1.4,4000,dict(rise=.05)),
 'foe_die':(['zombie-16.wav','zombie-21.wav','zombie-9.wav'],1.5,4000,dict(rise=.03)),
 'thunder':([('sfx100v2_thunder_01.ogg',0,5.2)],5.2,2600,dict(rise=.12)),
}
# A blow is heard when it is seen: no take may keep its attack for later. Milliseconds to half of its height.
LATE=dict(step=22,door=30,open=30,close=30,pick=22,swing=30,splash=30,swim=60,foe=90,thunder=200,fell=40,creak=60,drink=60,hurt=40,die=60,bow=45,sneeze=60,boom=8,eat=30)
late=lambda k:LATE.get(k,LATE.get(k.split('_')[0],8))
def attack(y): e=np.sqrt(np.maximum(mean(y*y,220),0)); return int(np.argmax(e>.5*e.max()))
def prompt(k,y):
    over=attack(y)-int((late(k)-3)*R/1000)
    if over<=0: return y
    y=y[over:].copy(); n=int(min(.004,late(k)/3000)*R); y[:n]*=np.sin(np.linspace(0,np.pi/2,n))**2; return y
takes={}
for k,(files,L,lp,more) in S.items():
    takes[k]=[]
    for f in files:
        if isinstance(f,tuple): x=read(F(f[0]),f[1],f[2])
        else: n,_,pk=f.partition('@'); x=read(F(n,pk))
        takes[k].append(soft(x,L,lp,**more))
sw=read(F('swim.wav')); m=0      # one stroke under water, in three shapes
for k,(a,n) in enumerate([(0,.85),(.5,.8),(1.0,.85)]): takes.setdefault('swim',[]).append(soft(sw[int(a*R):],n,2200,rise=.14,keep=True))
for k,lp in dict(drink=3200,hurt=3200,die=2600,bow=3600,sneeze=3600).items():      # of the old ones, without what was sharp
    for at,n in get(k): takes.setdefault(k,[]).append(soft(old[int(at*R):int((at+n)*R)],n,lp,rise=.012))
# An explosion in layers, as it reaches the ear: the crack with the flash, the blow of deep air right behind it, a roar
# that dies away among the hills, and what was thrown up coming down again.
def band(x,lo,hi): return sosfilt(butter(2,[lo,hi],'band',fs=R,output='sos'),x)
def part(x,at,n,fall): i=int(at*R); y=x[i:i+int(n*R)].copy(); y=np.pad(y,(0,int(n*R)-len(y))); y*=np.exp(-np.arange(len(y))/R/fall); return y/np.sqrt((y[:int(.12*R)]**2).mean()+1e-12)
def peak(x): e=mean(x*x,int(.02*R)); return max(0,int(np.argmax(e))/R-.004)
def lay(y,x,at,gain): i=int(at*R); n=min(len(x),len(y)-i); y[i:i+n]+=gain*x[:n]
crack=read(F('explosion.ogg')); stone=['bfh1_rock_breaking_01.ogg','bfh1_rock_hit_01.ogg','qubodupImpactStone.ogg']; fall_=['bfh1_rock_falling_01.ogg','stones_02.ogg','bfh1_rock_falling_02.ogg']
for k,n in enumerate((5,3,4)):
    y=np.zeros(int(2.9*R)); low=read('x/ai/boom_%d.wav'%n); far=read('x/ai/thunder_3.wav'); s=read(F(stone[k])); d=read(F(fall_[k]))
    lay(y,part(crack,peak(crack),.5,.12),0,.62); lay(y,part(s,max(0,onset(s,.2)/R),.3,.05),0,.34)
    lay(y,part(band(low,32,170),peak(low),2.6,.55),.018,1.0); lay(y,part(band(far,90,1500),peak(far),2.8,.75),.03,.42)
    for at,g in ((.55,.10),(.95,.06)): lay(y,part(d,max(0,onset(d,.1)/R),.8,.3),at+.07*k,g)
    n=int(.0015*R); y[:n]*=np.linspace(0,1,n); e=int(.9*R); y[-e:]*=np.cos(np.linspace(0,np.pi/2,e))**2; y*=.17/np.sqrt(mean(y*y,int(.05*R)).max()); takes.setdefault('boom',[]).append(.62*np.tanh(y/.62))
for k in takes:
    takes[k]=[prompt(k,y) for y in takes[k]]
    for y in takes[k]: assert attack(y)*1000/R<=late(k),(k,attack(y)*1000/R)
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
def drops(k,L):      # near drops over a far shower
    a=read(F('loop_rain.ogg')); m=int((L+3)*R); p=int(.8*R); n=len(a)-p; y=np.zeros(m+len(a)); q=np.sin(np.linspace(0,np.pi/2,p)); w=np.ones(len(a)); w[:p]=q; w[-p:]=q[::-1]
    for i in range(0,m,n): y[i:i+len(a)]+=a*w
    y=np.roll(y[:m],int(k*2.7*R)); b=sosfiltfilt(butter(2,600,'high',fs=R,output='sos'),read(glob.glob(A+'01*')[0],[60,200][k],L+3)); return y/np.sqrt((y*y).mean())+.7*b[:m]/np.sqrt((b*b).mean())
B=dict(wind=(aus('08',60,150),2600,160,.045),birds=(was('birds'),6000,900,.035),night=(aus('09',40,120),7000,300,.03),cave=(aus('06',30,110),1600,90,.045),rain=(drops,7500,450,.045),
 water=(aus('02',30,120),4200,180,.04),lava=(was('lava'),420,45,.05),under=(aus('06',60,170),620,60,.04),fire=(aus('07',30,100),6500,220,.045))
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
