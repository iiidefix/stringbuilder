# StringBuilder

StringBuilder builds lists of strings, such as file names, in a table. Each column holds either values you type or a formula that builds a value from the columns to its left.

Example: build `Series - 1x02 - b.mp4` from the columns `season`, `episode`, `name` and `ext`.

## Usage

Open `stringbuilder.html` in a browser. It needs no server, build step or dependencies.

1. Name the columns in the header row.
2. Tick the checkbox under a column to give it a formula, then type the formula next to the checkbox.
3. Type values into the columns without a formula.
4. Click **toRaw ↑** to copy the selected column to the Raw text field.

The page explains every button and function under **Documentation**.

### Buttons

| Button | Action |
|---|---|
| **save ↑** / **load ↓** | Save the table to the Raw field as JSON, or load it from there. Hold Shift on **save ↑** to format the JSON. |
| **toRaw ↑** / **fromRaw ↓** | Copy the selected column to the Raw field, one value per line, or fill it from there. Hold Shift on **toRaw ↑** to add a trailing newline. |
| **copy** / **paste** | Copy or paste the Raw field. They only show over HTTPS, because the browser clipboard needs it. |

## Formulas

A formula joins its parts without glue. Spaces between parts are ignored.

| Part | Example |
|---|---|
| String | `"text"`, with `\"` and `\\` as escapes |
| Number | `42`, `-3.14` |
| Column to the left | `@name`, `@{my column}` |
| Row number | `@!` |
| Global variable | `$name`, `${my var}` |
| Function | `pad(@episode; 2)` |

Functions: `abc`, `casel`, `caseu`, `len`, `regex`, `repeat`, `replace`, `slice`, `split`, `trim`, `if`, `calc`, `ceil`, `floor`, `round`, `pad`.

Example:

```
"\"" $name " - " @season "x" pad(@episode; 2) " - " @name @ext "\""
```

A formula with an error shows `#error:` and the reason in its cells.

## License

Copyright (C) 2016-2026 iiidefix

This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software
Foundation, either version 3 of the License, or (at your option) any later version.

This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR
A PARTICULAR PURPOSE. See the [GNU General Public License](LICENSE) for more details.

If you would like to use StringBuilder under a different license, contact the author.
