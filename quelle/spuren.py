# Zeitachse -> vereinfachte Spuren je Etappe und Ausfluege je Aufenthalt (nur Reisezeitraum, ohne Wohnort)
import json,math,sys,subprocess
from datetime import datetime,timedelta,timezone
S=json.loads(subprocess.check_output(['node','-e',"import('./stations.mjs').then(m=>console.log(JSON.stringify(m.default)))"]))
d=json.load(open(sys.argv[1]));dt=lambda s:datetime.fromisoformat(s.replace('Z','+00:00'))
def km(a,b):
  r=math.radians;h=math.sin(r(b[0]-a[0])/2)**2+math.cos(r(a[0]))*math.cos(r(b[0]))*math.sin(r(b[1]-a[1])/2)**2
  return 12742*math.asin(math.sqrt(min(1,h)))
G=lambda s:tuple(map(float,s[4:].split(',')))
T=[];fl=[]
for x in d:
  if not '2025-11-30'<=x['startTime'][:10]<='2026-05-28':continue
  for p in x.get('timelinePath',[]):T.append((dt(x['startTime'])+timedelta(minutes=float(p['durationMinutesOffsetFromStartTime'])),G(p['point'])))
  if 'visit' in x:
    q=G(x['visit']['topCandidate']['placeLocation']);T+=[(dt(x['startTime']),q),(dt(x['endTime']),q)]
  if 'activity' in x:
    a=x['activity']
    if a['topCandidate']['type']=='flying':fl.append((dt(x['startTime']),dt(x['endTime'])))
    else:T+=[(dt(x['startTime']),G(a['start'])),(dt(x['endTime']),G(a['end']))]
T=[t for t in T if not any(a<t[0]<b for a,b in fl)and km(t[1],(47.4,8.6))>120]
T.sort(key=lambda t:t[0])
# Ausreisser entfernen
U=[]
for i,t in enumerate(T):
  if 0<i<len(T)-1 and U:
    a,b=U[-1],T[i+1]
    if km(a[1],t[1])>3 and km(a[1],t[1])+km(t[1],b[1])>4*max(1,km(a[1],b[1])):continue
  U.append(t)
T=U
def rdp(p,e):
  if len(p)<3:return p
  (y0,x0),(y1,x1)=p[0],p[-1];c=math.cos(math.radians(y0));best=0;k=0
  for i in range(1,len(p)-1):
    X,Y=(p[i][1]-x0)*c,p[i][0]-y0;A,B=(x1-x0)*c,y1-y0;L=A*A+B*B;u=max(0,min(1,(X*A+Y*B)/L)) if L else 0
    D=math.hypot(X-u*A,Y-u*B)
    if D>best:best,k=D,i
  return rdp(p[:k+1],e)[:-1]+rdp(p[k:],e) if best>e else [p[0],p[-1]]
lok=lambda i,h:datetime.fromisoformat(S[i][2]).replace(tzinfo=timezone.utc)+timedelta(hours=h-S[i][4]/15)
P=lambda i:(S[i][3],S[i][4])
out={'etappen':{},'ausfluege':{}};N=len(S);grenze=[lok(0,0)]
for i in range(1,N):
  a,b=P(i-1),P(i);n=km(a,b);r=min(12,max(1.5,n*.15));w=[t for t in T if lok(i,-14)<=t[0]<=lok(i,34)]
  # Ankunft: erster Punkt nahe b nach dem letzten Punkt nahe a
  nb=[k for k,t in enumerate(w) if km(t[1],b)<r and t[0]<lok(i,30)]
  best=None
  for k in nb:
    na=[j for j in range(k) if km(w[j][1],a)<r]
    if na:best=(na[-1],k);break
  if best and S[i][5]!='flug':
    pts=[a]+[t[1] for t in w[best[0]:best[1]+1]]+[b];out['etappen'][i]=pts;grenze.append((w[best[0]][0],w[best[1]][0]))
  else:
    grenze.append((lok(i,12),lok(i,12)))
    if S[i][5]!='flug':print('keine Spur:',i,S[i-1][0],'>',S[i][0],round(n),'km')
for i in range(1,N-1):
  t0,t1=grenze[i][1],grenze[i+1][0];pts=[t[1] for t in T if t0<=t[0]<=t1 and km(t[1],P(i))<260]
  # Rueckfahrt vom/zum Flughafen gehoert dazu; Spruenge ueber 60 km trennen
  seg=[[]]
  for p in pts:
    if seg[-1] and km(seg[-1][-1],p)>60:seg.append([])
    seg[-1].append(p)
  s=[rdp(q,.0025) for q in seg if len(q)>1]
  s=[q for q in s if sum(km(u,v) for u,v in zip(q,q[1:]))>3]
  if s:out['ausfluege'][i]=s
f=lambda q:[[round(x,3),round(y,3)] for y,x in q]
for i,p in out['etappen'].items():
  L=sum(km(u,v) for u,v in zip(p,p[1:]));q=rdp(p,.002);out['etappen'][i]=f(q)
  if L>2.2*km(P(i-1),P(i)) or len(q)<4:print(i,S[i-1][0],'>',S[i][0],'luft',round(km(P(i-1),P(i))),'spur',round(L),'pkt',len(q))
out['ausfluege']={i:[f(q) for q in s] for i,s in out['ausfluege'].items()}
json.dump(out,open('spuren.json','w'));print(len(out['etappen']),'Etappen',sum(len(p) for p in out['etappen'].values()),'Punkte;',len(out['ausfluege']),'Ausfluege',sum(len(q) for s in out['ausfluege'].values() for q in s))
