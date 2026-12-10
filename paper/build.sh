#!/bin/sh
# Build the PDF from the Markdown source (pandoc + typst), from the paper/ directory.
cd "$(dirname "$0")" && pandoc checking-one-claim.md --citeproc -o checking-one-claim.pdf --pdf-engine=typst -V papersize=a4 -V mainfont="Libertinus Serif" -V fontsize=10.5pt
