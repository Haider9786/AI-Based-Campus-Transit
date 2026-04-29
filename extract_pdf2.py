from PyPDF2 import PdfReader

r = PdfReader(r'c:\Users\ZULFIQAR COMPUTER\Desktop\FYP-1\FYP Documentation - final.pdf')

# Print first 8 pages fully (the truncated ones)
for i in range(min(8, len(r.pages))):
    text = r.pages[i].extract_text()
    if text and text.strip():
        print(f'\n--- Page {i+1} ---')
        print(text)
