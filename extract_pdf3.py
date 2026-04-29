from PyPDF2 import PdfReader

r = PdfReader(r'c:\Users\ZULFIQAR COMPUTER\Desktop\FYP-1\FYP Documentation - final.pdf')

# Print pages 1-4 fully (project overview, objectives, tools)
for i in range(4):
    text = r.pages[i].extract_text()
    if text and text.strip():
        print(f'\n--- Page {i+1} ---')
        print(text)
