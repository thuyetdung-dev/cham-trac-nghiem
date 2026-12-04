import gzip, numpy as np, torch, torch.nn as nn, torch.nn.functional as F, json, math, time
torch.manual_seed(0); np.random.seed(0)
def load(f, off): return np.frombuffer(gzip.open(f).read(), np.uint8, offset=off)
Xtr = load('train-images-idx3-ubyte.gz',16).reshape(-1,28,28)/255.; ytr = load('train-labels-idx1-ubyte.gz',8)
Xte = load('t10k-images-idx3-ubyte.gz',16).reshape(-1,28,28)/255.; yte = load('t10k-labels-idx1-ubyte.gz',8)
X = torch.tensor(np.concatenate([Xtr,Xte[:5000]]),dtype=torch.float32).unsqueeze(1); Y = torch.tensor(np.concatenate([ytr,yte[:5000]]),dtype=torch.long)
Xv = torch.tensor(Xte[5000:],dtype=torch.float32).unsqueeze(1); Yv=torch.tensor(yte[5000:],dtype=torch.long)
R = json.load(open('/home/claude/h/real.json'))
rx, ry, rs = [], [], []
for d in R:
    for s, cells in ((d['sbd'], d['hs']), (d['made'], d['hm'])):
        for ch, c in zip(s, cells):
            if ch.isdigit() and c: rx.append(np.array(c).reshape(28,28)/255.); ry.append(int(ch)); rs.append(d['i'])
Xr = torch.tensor(np.array(rx),dtype=torch.float32).unsqueeze(1); Yr = torch.tensor(ry)
import sys
MODE=sys.argv[2] if len(sys.argv)>2 else 'none'
rs=np.array(rs)
if MODE=='cv': tr_m = rs%2==0
elif MODE=='all': tr_m = np.ones(len(rs),bool)
else: tr_m = np.zeros(len(rs),bool)
te_m = ~tr_m if MODE!='all' else np.ones(len(rs),bool)
XrT, YrT = Xr[torch.tensor(tr_m)], Yr[torch.tensor(tr_m)]
Xr, Yr = Xr[torch.tensor(te_m)], Yr[torch.tensor(te_m)]
print('real train',len(YrT),'test',len(Yr))

class Net(nn.Module):
    def __init__(s):
        super().__init__()
        s.c1=nn.Conv2d(1,16,3,padding=1); s.c2=nn.Conv2d(16,32,3,padding=1); s.c3=nn.Conv2d(32,48,3); s.fc=nn.Linear(48*5*5,10)
    def forward(s,x):
        x=F.max_pool2d(F.relu(s.c1(x)),2); x=F.max_pool2d(F.relu(s.c2(x)),2); x=F.relu(s.c3(x))
        return s.fc(x.flatten(1))

def renorm(x):
    # chuẩn hoá lại như bộ cắt trong app: khung chữ cạnh lớn = 20, đặt theo trọng tâm
    out = torch.zeros_like(x)
    xn = x.numpy()
    for k in range(x.shape[0]):
        a = xn[k,0]; ys, xs = np.nonzero(a > 0.1)
        if len(ys) == 0: continue
        y0,y1,x0,x1 = ys.min(), ys.max()+1, xs.min(), xs.max()+1
        crop = torch.tensor(a[y0:y1,x0:x1])[None,None]
        h,w = crop.shape[2:]; sc = 20/max(h,w); th,tw = max(1,round(h*sc)), max(1,round(w*sc))
        sm = F.interpolate(crop,(th,tw),mode='area')[0,0].numpy()
        m = sm.max(); sm = np.clip(sm/max(0.35,m),0,1)
        tot = sm.sum(); cy = (sm.sum(1)*np.arange(th)).sum()/tot; cx=(sm.sum(0)*np.arange(tw)).sum()/tot
        oy, ox = int(round(14-cy-0.5)), int(round(14-cx-0.5))
        o = np.zeros((28,28),np.float32)
        for j in range(th):
            Y_=j+oy
            if 0<=Y_<28:
                for i0 in range(tw):
                    X_=i0+ox
                    if 0<=X_<28: o[Y_,X_]=sm[j,i0]
        out[k,0]=torch.tensor(o)
    return out

def styl(x, y):
    # chữ số kiểu viết tay Việt Nam: số 1 có nét móc (và chân), số 7 có gạch ngang
    xn = x.numpy()
    for k in range(len(y)):
        a = xn[k,0]
        if y[k]==1 and np.random.rand()<0.6:
            ys,xs=np.nonzero(a>0.3)
            if len(ys)==0: continue
            t=ys.argmin(); y0,x0=ys[t],xs[t]; H=ys.max()-ys.min()+1
            L=H*np.random.uniform(0.25,0.45); ang=np.radians(np.random.uniform(25,65)); th=np.random.randint(1,3)
            for u in np.linspace(0,1,30):
                yy=int(round(y0+u*L*np.sin(ang))); xx=int(round(x0-u*L*np.cos(ang)))
                a[max(0,yy-th//2):yy+th, max(0,xx-th//2):xx+th]=1
            if np.random.rand()<0.35:
                b=ys.max(); xb=xs[ys.argmax()]; w=int(H*np.random.uniform(0.25,0.45))
                a[max(0,b-1):b+1, max(0,xb-w):xb+w]=1
        if y[k]==7 and np.random.rand()<0.35:
            ys,xs=np.nonzero(a>0.3)
            if len(ys)==0: continue
            ym=int((ys.min()+ys.max())/2); row=xs[ys==ym]
            if len(row): xc=int(row.mean()); w=np.random.randint(3,6); a[ym:ym+2, max(0,xc-w):xc+w]=1
    return x

def augment(x):
    B = x.shape[0]
    ang = (torch.rand(B)-0.5)*2*math.radians(12); sh=(torch.rand(B)-0.5)*0.5
    sx = 0.8+torch.rand(B)*0.35; sy = sx*(0.85+torch.rand(B)*0.3)
    tx=(torch.rand(B)-0.5)*0.15; ty=(torch.rand(B)-0.5)*0.15
    c,s=torch.cos(ang),torch.sin(ang)
    th=torch.stack([torch.stack([c/sx, (-s+sh)/sx, tx],1), torch.stack([s/sy, c/sy, ty],1)],1)
    g=F.affine_grid(th,x.shape,align_corners=False); x=F.grid_sample(x,g,align_corners=False)
    # độ dày nét
    r=torch.rand(B)
    dil=F.max_pool2d(x,3,1,1); ero=-F.max_pool2d(-x,3,1,1)
    x=torch.where((r<0.3)[:,None,None,None],dil,torch.where((r>0.85)[:,None,None,None],ero,x))
    # mờ / độ đậm
    if True:
        k=torch.tensor([[1,2,1],[2,4,2],[1,2,1]],dtype=torch.float32)/16
        bl=F.conv2d(x,k[None,None],padding=1); x=torch.where((torch.rand(B)<0.3)[:,None,None,None],bl,x)
    x = x.clamp(0,1)**(0.6+torch.rand(B,1,1,1)*0.9)
    x = x*(0.6+0.4*torch.rand(B,1,1,1))
    # mẩu khung còn sót + vệt đứt do xoá đường kẻ
    for k in range(B):
        if np.random.rand()<0.25:
            yy=np.random.choice([np.random.randint(0,5),np.random.randint(23,28)]); x0=np.random.randint(0,14); w=np.random.randint(5,20)
            x[k,0,yy:yy+np.random.randint(1,3),x0:x0+w]=np.random.uniform(0.4,1)
        if np.random.rand()<0.15:
            xx=np.random.choice([np.random.randint(0,4),np.random.randint(24,28)]); y0=np.random.randint(0,14); hh=np.random.randint(5,22)
            x[k,0,y0:y0+hh,xx:xx+np.random.randint(1,3)]=np.random.uniform(0.4,1)
        if np.random.rand()<0.15:
            yy=np.random.randint(4,24); x[k,0,yy:yy+np.random.randint(1,3),:]=0
    x = (x + torch.rand_like(x)*0.08*(torch.rand(B,1,1,1)<0.3)).clamp(0,1)
    return x

net=Net(); opt=torch.optim.Adam(net.parameters(),2e-3)
EP=int(__import__('sys').argv[1]) if len(__import__('sys').argv)>1 else 6
sched=torch.optim.lr_scheduler.OneCycleLR(opt,3e-3,total_steps=EP*(len(X)//128+1))
def evalset(xx,yy):
    net.eval()
    with torch.no_grad(): p=net(xx).argmax(1)
    net.train(); return (p==yy).float().mean().item(), p
for ep in range(EP):
    t=time.time(); perm=torch.randperm(len(X))
    for i in range(0,len(X),128):
        idx=perm[i:i+128]; xb=X[idx].clone(); yb=Y[idx]
        if len(YrT):
            j=torch.randint(0,len(YrT),(24,)); xb=torch.cat([xb,XrT[j].clone()]); yb=torch.cat([yb,YrT[j]])
        xb=augment(styl(xb,yb.numpy()))
        if np.random.rand()<0.5: xb=renorm(xb)
        loss=F.cross_entropy(net(xb),yb,label_smoothing=0.05)
        opt.zero_grad(); loss.backward(); opt.step(); sched.step()
    a,_=evalset(Xv,Yv); b,p=evalset(Xr,Yr)
    print(ep,round(loss.item(),3),'mnist',round(a,4),'real',round(b,4),round(time.time()-t),'s',flush=True)
torch.save(net.state_dict(),'net.pt')
_,p=evalset(Xr,Yr); bad=[(i,int(Yr[i]),int(p[i])) for i in range(len(Yr)) if p[i]!=Yr[i]]; print('bad',bad)
