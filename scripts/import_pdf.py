"""Import the supplied edition without rewriting or inventing religious text.
Run: python scripts/import_pdf.py PATH_TO_PDF
Requires: pip install pymupdf
"""
import argparse, hashlib, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding='utf8')

def readable(text):
    paragraphs = re.split(r'\n\s*\n', text.strip())
    return '\n\n'.join(re.sub(r'[ \t]+', ' ', re.sub(r'(?<=\S)\n(?=\S)', ' ', p.strip())).strip() for p in paragraphs if p.strip())

def import_book(source, cache=None):
    if cache:
        raw = json.loads(Path(cache).read_text(encoding='utf8'))
    else:
        import pymupdf
        with pymupdf.open(source) as pdf:
            raw = [p.get_text(sort=True) for p in pdf]
    assert len(raw) == 1024, 'This parser targets the supplied 1024-page edition.'
    pages=[]
    for i,text in enumerate(raw):
        lines=text.rstrip().splitlines()
        # Strip the printed footer only; archive preserves every original extracted character.
        if lines and re.fullmatch(r'\s*\d+\s*',lines[-1]): lines.pop()
        pages.append('\n'.join(lines).strip())
    def markers(start,end,pattern):
        return [(i,m.start(),m.end(),m) for i in range(start-1,end) for m in re.finditer(pattern,pages[i],re.M|re.I)]
    sermons=markers(324,732,r'^[ \t]*Sermon\s*(\d+)\s*$')
    letters=markers(733,852,r'^[ \t]*(?:Letter|I?instruction|Invocation|Will|Commandment|Document(?:1 Of Instruction)?)\s*(\d+)\s*$')
    sayings=markers(853,959,r'^[ \t]*(\d{1,3})(?:-(\d+))?[. ]\s*(?=[A-Z(])')
    # Saying 474 shares a line with the previous saying's footnote reference.
    for i in range(852,959):
        for m in re.finditer(r'(?<=289 )474\.\s*',pages[i]): sayings.append((i,m.start(),m.end(),m))
    sayings.sort(key=lambda v:(v[0],v[1]))
    entries=[]
    special=[]
    for type_,heads,bound in [('Sermons',sermons,(732,0)),('Letters',letters,(852,0)),('Sayings',sayings,(959,0))]:
        for j,(pi,begin,body_start,m) in enumerate(heads):
            rawnum=m[1] if m.lastindex else '474'
            number=int(rawnum)
            note=None
            if type_=='Sermons' and number in (921,961):
                number=int(rawnum[:-1]); note='The source text joins a superscript footnote marker to this sermon number.'
            if type_=='Sayings' and pi==924 and number==352:
                number=332; note='The source labels this item 352 between 331 and 333. Indexed here as 332; original label retained in the source-book view.'
            endpage,endpos=(heads[j+1][0],heads[j+1][1]) if j+1<len(heads) else bound
            sections=[]
            for pn in range(pi,endpage+1):
                part=pages[pn][body_start if pn==pi else 0:endpos if pn==endpage else None]
                text=readable(part)
                if text: sections.append({'page':pn+1,'text':text})
            full='\n\n'.join(s['text'] for s in sections)
            first=full.split('\n\n')[0]
            label=type_[:-1]
            title=first if type_!='Sayings' and 8<len(first)<=145 else f'{label} {number}'
            desc=first[:175]+('…' if len(first)>175 else '')
            search=full.lower()
            rules=[('Justice',r'\b(justice|injustice|oppression|oppressed)\b'),('Knowledge',r'\b(knowledge|learning|wisdom|learned)\b'),('Patience',r'\b(patience|patient|forbearance)\b'),('Leadership',r'\b(governor|ruler|governance|government)\b'),('Faith & Worship',r'\b(allah|worship|prayer|faith)\b'),('Character',r'\b(kindness|character|generosity|honesty)\b')]
            # Discovery tags are mechanical suggestions, not scholarly classifications.
            tags=[t for t,pat in rules if re.search(pat,search)] or ['Character']
            e={'type':type_,'number':number,'title':title,'desc':desc,'text':full,'topic':tags[0],'topics':tags,'sections':sections,'pageStart':pi+1,'pageEnd':sections[-1]['page'],'sourceLabel':m[0].strip(),'editorialNote':note,'arabic':None,'urdu':None}
            entries.append(e)
            if note:special.append({'type':type_,'number':number,'note':note,'page':pi+1})
    counts={t:sum(e['type']==t for e in entries) for t in ['Sermons','Letters','Sayings']}
    print('Missing sayings:', sorted(set(range(1,490))-{e['number'] for e in entries if e['type']=='Sayings'}))
    assert counts=={'Sermons':238,'Letters':79,'Sayings':489}, counts
    assert len({(e['type'],e['number']) for e in entries})==len(entries)
    for t,limit in [('Sermons',239),('Letters',79),('Sayings',489)]:
        missing=sorted(set(range(1,limit+1))-{e['number'] for e in entries if e['type']==t})
        assert missing==([24] if t=='Sermons' else []), (t,missing)
    metadata={'title':'Peak of Eloquence: Nahjul-Balagha','edition':'Seventh U.S. Edition, 2009','editor':'Yasin T. Al-Jibouri','commentaryCredit':'Martyr Ayatollah Murtada Mutahhari (as credited on the title page)','publisher':'Tahrike Tarsile Qur’an, Inc.','isbn':['978-1-879402-34-8','978-1-879402-35-5'],'language':'English','pageCount':len(raw),'counts':counts,'sha256':hashlib.sha256(Path(source).read_bytes()).hexdigest(),'pdfUrl':'source/nahjul-balagha.pdf','reviewStatus':'Machine extracted; not fully proofread','license':'No reuse license identified in the supplied edition.','numberingNotes':['The supplied edition skips Sermon 24; no replacement text has been invented.']+ [x['note'] for x in special], 'topicMethod':'Automatic keyword suggestions from text and commentary; not scholarly classifications.'}
    write(ROOT/'public/data/library.json',entries)
    write(ROOT/'src/data/source.json',metadata)
    write(ROOT/'public/data/pages.json',[{'number':i+1,'text':text} for i,text in enumerate(raw)])
    write(ROOT/'scripts/import-report.json',{'source':metadata,'entryCount':len(entries),'pagesArchived':len(raw),'emptyExtractedPages':[i+1 for i,p in enumerate(raw) if not p.strip()],'corrections':special,'checks':['Unique content IDs','Complete letter and saying sequences','Source-specific sermon gap retained','All PDF pages archived']})
    print(json.dumps({'counts':counts,'entries':len(entries),'pages':len(raw),'notes':metadata['numberingNotes']},indent=2))
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('pdf');parser.add_argument('--cache');args=parser.parse_args()
    import_book(args.pdf,args.cache)


