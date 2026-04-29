from PyPDF2 import PdfReader

r = PdfReader(r'c:\Users\ZULFIQAR COMPUTER\Desktop\FYP-1\FYP Documentation - final.pdf')
print(f'Total Pages: {len(r.pages)}')

for i in range(len(r.pages)):
    text = r.pages[i].extract_text()
    if text and text.strip():
        print(f'\n--- Page {i+1} ---')
        print(text[:4000])
