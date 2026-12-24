# VSCodium Fix and CSS Organizer

## VSCodium does not launch after a permission change

1. Start VSCodium from the terminal with detailed output to see the error:

   ```bash
   codium --verbose
   ```

2. If the error mentions `chrome-sandbox`, restore its owner and permissions:

   ```bash
   sudo chown root:root /usr/share/codium/chrome-sandbox
   sudo chmod 4755 /usr/share/codium/chrome-sandbox
   ```

3. Launch VSCodium again.

## Organize the custom CSS

From the folder that contains `custom-css.css` and `organize_css.py`, run:

```bash
python3 organize_css.py custom-css.css
```

This adds section headings and saves the result as `custom-css.organized.css`. The original file is not changed.
