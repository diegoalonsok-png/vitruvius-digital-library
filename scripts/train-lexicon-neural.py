"""CPU-only concept retrieval model for Lexicon; no user queries collected.
Training source: repository Conceptus aliases + explicitly reviewed corrections.
Exports a compact linear PyTorch classifier for offline JS inference.
"""
import argparse, hashlib, json, math, pathlib, random, re, unicodedata
import torch
from torch import nn

ROOT = pathlib.Path(__file__).resolve().parents[1]
DIM = 256
SEED = 20261129
def norm(s):
    s = ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if not unicodedata.category(c).startswith('M'))
    return ' '.join(s.replace('ς','σ').split())
def bucket(s):
    h = 2166136261
    for c in s:
        h = ((h ^ ord(c)) * 16777619) & 0xffffffff
    return h % DIM
def features(s):
    s = '^' + norm(s) + '$'
    v = [0.] * DIM
    for n in (2,3,4):
        for i in range(len(s)-n+1):
            v[bucket(s[i:i+n])] += 1.
    scale = math.sqrt(sum(x*x for x in v)) or 1.
    return [x/scale for x in v]
def load():
    concepts = json.loads((ROOT/'data/lexicon/conceptus.json').read_text(encoding='utf-8'))['concepts']
    labels, aliases = [], {}
    for item in concepts:
        if not item.get('la') and not item.get('grc'): continue
        i = len(labels)
        labels.append({k:item.get(k, [] if k != 'id' else '') for k in ('id','la','grc','modern')})
        for a in list(item.get('la',[]))+list(item.get('grc',[]))+[w for lang in ('es','en','fr') for w in item.get('modern',{}).get(lang,[])]:
            key=norm(a)
            if key: aliases.setdefault(key,set()).add(i)
    pairs = [(a,next(iter(ids))) for a,ids in sorted(aliases.items()) if len(ids)==1]
    byclass = {}
    for a,i in pairs: byclass.setdefault(i,[]).append(a)
    train, val = [], []
    for i, words in sorted(byclass.items()):
        words.sort(key=lambda x:hashlib.sha256(x.encode()).hexdigest())
        n = max(1,len(words)//4) if len(words)>=4 else 0
        val.extend((a,i) for a in words[:n]);train.extend((a,i) for a in words[n:])
    # Reviewed feedback never overrides a known alias or held-out example.
    corrections=ROOT/'data/lexicon/neural-reviewed-feedback.json'
    if corrections.exists():
        ids={x['id']:i for i,x in enumerate(labels)}
        seen={a for a,_ in train+val}
        for row in json.loads(corrections.read_text(encoding='utf-8')).get('entries',[]):
            if row.get('reviewed') is not True: continue
            a=norm(str(row.get('term','')))
            if not a or len(a)>80 or a in seen or a in aliases or row.get('concept') not in ids: continue
            if not re.fullmatch(r'[^\W\d_]+(?: [^\W\d_]+){0,3}',a,re.UNICODE): continue
            train.append((a,ids[row['concept']]));seen.add(a)
    return labels,train,val
def tensors(rows):
    return torch.tensor([features(a) for a,_ in rows],dtype=torch.float32),torch.tensor([i for _,i in rows],dtype=torch.long)
def metric(w,b,rows):
    x,y=tensors(rows)
    with torch.no_grad():
        ranks=(x@w.T+b).argsort(dim=1,descending=True)
        return {'top1':float((ranks[:,0]==y).float().mean()),'top3':float((ranks[:,:3]==y[:,None]).any(1).float().mean()),'n':len(rows)}
def variants(word):
    # Deterministic single-edit examples, never generated from test aliases for training.
    if len(word)<4: return []
    middle=len(word)//2
    options=[word[:middle]+word[middle+1:],
             word[:middle]+word[middle]*2+word[middle+1:],
             word[:middle-1]+word[middle]+word[middle-1]+word[middle+1:]]
    return sorted(set(v for v in options if v!=word and len(v)>=3 and '  ' not in v))
def augmented(train,val):
    known={a for a,_ in train+val}
    test_variants={v for a,_ in val for v in variants(a)}
    candidates={}
    for a,i in train:
        for v in variants(a):
            if v not in known and v not in test_variants:
                candidates.setdefault(v,set()).add(i)
    return train+[(v,next(iter(ids))) for v,ids in sorted(candidates.items()) if len(ids)==1]
def noisy_test(train,val):
    forbidden={a for a,_ in train+val}
    candidates={}
    for a,i in val:
        for v in variants(a):
            if v not in forbidden: candidates.setdefault(v,set()).add(i)
    return [(v,next(iter(ids))) for v,ids in sorted(candidates.items()) if len(ids)==1]
def nearest_metric(x,y,rows):
    vx,vy=tensors(rows)
    nearest=(vx@x.T).argsort(dim=1,descending=True)
    base1=base3=0
    for indices,target in zip(nearest.tolist(),vy.tolist()):
        ranked=list(dict.fromkeys(y[i].item() for i in indices))
        base1+=ranked[0]==target;base3+=target in ranked[:3]
    return {'top1':base1/len(rows),'top3':base3/len(rows),'n':len(rows)}
def main():
    p=argparse.ArgumentParser();p.add_argument('--output',default='data/lexicon/neural-model.json');p.add_argument('--report',default='data/lexicon/neural-report.json');p.add_argument('--epochs',type=int,default=180);args=p.parse_args()
    torch.manual_seed(SEED);random.seed(SEED);torch.set_num_threads(1)
    labels,train,val=load()
    if len(val)<20 or len(labels)<3: raise SystemExit('Insufficient independent validation')
    base_x,base_y=tensors(train)
    expanded=augmented(train,val)
    x,y=tensors(expanded)
    model=nn.Linear(DIM,len(labels));opt=torch.optim.AdamW(model.parameters(),lr=.025,weight_decay=.01)
    for epoch in range(args.epochs):
        for batch in torch.randperm(len(y)).split(64):
            opt.zero_grad();loss=nn.functional.cross_entropy(model(x[batch]),y[batch]);loss.backward();opt.step()
    w,b=model.weight.detach(),model.bias.detach()
    score=metric(w,b,val)
    baseline=nearest_metric(base_x,base_y,val)
    noise=noisy_test(expanded,val)
    noisy_score=metric(w,b,noise) if noise else None
    noisy_baseline=nearest_metric(base_x,base_y,noise) if noise else None
    out=ROOT/args.output; report=ROOT/args.report
    old=None
    if out.exists():
        previous=json.loads(out.read_text(encoding='utf-8'))
        if previous.get('labels')==labels and previous.get('dim')==DIM:
            old=metric(torch.tensor(previous['weights']),torch.tensor(previous['bias']),val)
    accepted=score['top3']>=max(.25,baseline['top3'],old['top3'] if old else 0) and score['top1']>=max(.15,baseline['top1'],old['top1'] if old else 0)
    if noisy_score:
        accepted=accepted and noisy_score['top1']>=noisy_baseline['top1'] and noisy_score['top3']>=noisy_baseline['top3']
    # Equal scores do not trigger new model versions.
    if old and score['top1']<=old['top1']+1e-7 and score['top3']<=old['top3']+1e-7: accepted=False
    report.parent.mkdir(parents=True,exist_ok=True)
    report.write_text(json.dumps({'schema':'lexicon-neural-report-v1','training_examples':len(train),'augmented_examples':len(expanded),'validation':score,'baseline':baseline,'typo_validation':noisy_score,'typo_baseline':noisy_baseline,'previous':old,'promoted':accepted,'limitations':'Held-out Conceptus aliases; not a benchmark of full-text retrieval or complex questions.'},indent=2)+'\n',encoding='utf-8')
    print(report.read_text())
    if accepted:
        payload={'schema':'lexicon-neural-v1','dim':DIM,'labels':labels,'weights':[[round(v,6) for v in row] for row in w.tolist()],'bias':[round(v,6) for v in b.tolist()]}
        out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(payload,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
if __name__=='__main__':main()
