## About

**cps (C Project Scaffold)** is a VS Code extension for scaffolding C projects, generating project structures, and creating C source and header file templates.

## Platform & Build Requirements

- The extension uses the VS Code API and is not restricted to Linux.
- Building a generated project requires `make`, `gcc` with C11 support, and a Unix-like shell. The Makefile uses shell commands such as `mkdir -p` and `rm -rf`.
- Linux and macOS provide suitable environments when the required build tools are installed. On Windows, use WSL or a compatible environment such as MSYS2 with the required tools installed.

---

## Commands

| Command Title                        | Command ID               | Behavior                                                                                  |
| ------------------------------------ | ------------------------ | ----------------------------------------------------------------------------------------- |
| **CPS: Initialize C Project**        | `cps.initProject`        | Scaffolds the C project layout in the active workspace folder.                            |
| **CPS: Create Source File**          | `cps.createSource`       | Creates `src/<name>.c` from a user-provided `<name>`.                                     |
| **CPS: Create Header File**          | `cps.createHeader`       | Creates `include/<name>.h` with include guards from a user-provided `<name>`.             |
| **CPS: Create Source & Header Pair** | `cps.createPair`         | Creates `include/<name>.h` (with guards) and `src/<name>.c` (with `#include "<name>.h"`). |
| **CPS: Switch Source / Header**      | `cps.switchHeaderSource` | Opens and focuses the matching `.h` or `.c` file for the active editor.                   |

---

## Rules & Behavior

### 1. Workspace & Project Scaffolding (`cps.initProject`)

- **Workspace check:** If no workspace folder is open, show an error message and exit.
- **Conflict check:** Check whether any target path (`src`, `build`, `include`, `Makefile`, or `src/main.c`) already exists in the workspace root.
- If **none** exist, create the structure immediately without prompting.
- If **any** exist, prompt the user to confirm overwriting or merging before writing files.

- **Generated structure:**
- `src/` — contains `main.c` with a standard C11 `hello world` program.
- `include/` — holds `.h` header files.
- `build/` — output directory for build artifacts (`mkdir -p build` in `Makefile`; not tracked in Git unless needed, or initialized on build/clone).
- `Makefile` — uses the template below.
- `.gitignore` — ignores `build/` and `app`.

### 2. File & Pair Generation (`cps.createSource`, `cps.createHeader`, `cps.createPair`)

- **Input normalization:** Accept `<name>` with or without `.c` or `.h` extension (for example, `foo` or `foo.c` -> `src/foo.c`; `foo` or `foo.h` -> `include/foo.h`). Reject empty names, path traversal (`..`), or invalid filename characters.
- **Include guards:** Generate uppercase `#ifndef` / `#define` / `#endif` guards derived from the filename with invalid macro characters (`-`, `.`, spaces, etc.) replaced by `_` and prefixed to avoid collisions (for example, `CPS_FOO_H`).
- **Header include path:** Because `Makefile` passes `-Iinclude`, generated `.c` files include the header by filename only: `#include "<name>.h"`.

### 3. Switching Between Source and Header (`cps.switchHeaderSource`)

- Check the currently active editor file:
- If active file is `src/<name>.c`, target `include/<name>.h`.
- If active file is `include/<name>.h`, target `src/<name>.c`.

- If the target file does **not** exist, do nothing.
- If the target file is **already open** in an editor tab/group, switch focus to it; otherwise, open it and focus it.

---

## Makefile Template

```makefile
CC = gcc
CFLAGS = -std=c11 -Wall -Wextra -Wpedantic -Iinclude

SRC = $(wildcard src/*.c)
TARGET = build/app

all: $(TARGET)

$(TARGET): $(SRC)
	mkdir -p build
	$(CC) $(CFLAGS) $(SRC) -o $(TARGET)

clean:
	rm -rf build

.PHONY: all clean

```
