from PyPDF2 import PdfReader

r = PdfReader(r'c:\Users\shoai\Desktop\FYP-1\FYP Documentation - final.pdf')
f = open(r'c:\Users\shoai\Desktop\FYP-1\fyp_doc_text.txt', 'w', encoding='utf-8')
f.write(f'Total Pages: {len(r.pages)}\n')
for i in range(len(r.pages)):
    text = r.pages[i].extract_text()
    if text and text.strip():
        f.write(f'\n--- Page {i+1} ---\n')
        f.write(text)
f.close()
print('Done')
