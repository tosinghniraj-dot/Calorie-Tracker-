#!/bin/bash
# Cloudflare Pages build: only the files the app needs go into dist/
set -e
rm -rf dist
mkdir dist
cp -r index.html manifest.json icon.svg sw.js css js dist/
sed -i "s/__BUILD_DATE__/$(date -u +'%d %b %Y %H:%M UTC')/g" dist/index.html
