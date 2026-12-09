## About

**cps (C Project Scaffold)** is a VS Code extension for scaffolding C and C++ projects, generating project structures, and creating source and header file templates.

## Platform & Build Requirements

- The extension uses the VS Code API and is not restricted to Linux.
- Building a generated C project requires `make`, `gcc` with C11 support; a generated C++ project requires `make`, `g++` with C++17 support. Both Makefiles use shell commands such as `mkdir -p` and `rm -rf`.
- Linux and macOS provide suitable environments when the required build tools are installed. On Windows, use WSL or a compatible environment such as MSYS2 with the required tools installed.

---

## Commands

| Command Title                        | Command ID               | Behavior                                                                                  |
| ------------------------------------ | ------------------------ | ----------------------------------------------------------------------------------------- |
| **CPS: Initialize C Project**        | `cps.initProject`        | Scaffolds the C project layout in the active workspace folder.                            |
| **CPS: Initialize C++ Project**      | `cps.initCppProject`     | Scaffolds a C++17 project with `src/main.cpp` and a C++ Makefile.                         |
| **CPS: Create Source File**          | `cps.createSource`       | Creates `src/<name>.c` from a user-provided `<name>`.                                     |
| **CPS: Create Header File**          | `cps.createHeader`       | Creates `include/<name>.h` with include guards from a user-provided `<name>`.             |
| **CPS: Create Source & Header Pair** | `cps.createPair`         | Creates `include/<name>.h` (with guards) and `src/<name>.c` (with `#include "<name>.h"`). |
| **CPS: Create C++ Source File**      | `cps.createCppSource`    | Creates `src/<name>.cpp` from a user-provided `<name>`.                                   |
| **CPS: Create C++ Header File**      | `cps.createCppHeader`    | Creates `include/<name>.hpp` with include guards from a user-provided `<name>`.           |
| **CPS: Create C++ Source & Header Pair** | `cps.createCppPair`     | Creates an `.hpp` header and matching `.cpp` source.                                     |
| **CPS: Switch Source / Header**      | `cps.switchHeaderSource` | Opens and focuses the matching C or C++ source/header file for the active editor.         |

---

## Rules & Behavior

### 1. Workspace & Project Scaffolding (`cps.initProject`, `cps.initCppProject`)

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

The C++ project uses `src/main.cpp`, `.hpp` headers, `g++`, C++17, and `src/*.cpp`.

### 2. File & Pair Generation (`cps.createSource`, `cps.createHeader`, `cps.createPair`)

- **Input normalization:** Accept `<name>` with or without the matching extension (`.c` / `.h` for C and `.cpp` / `.hpp` for C++).
- Reject empty names, path traversal (`..`), mismatched extensions, or invalid filename characters.
- **Include guards:** Generate uppercase `#ifndef` / `#define` / `#endif` guards derived from the filename with invalid macro characters (`-`, `.`, spaces, etc.) replaced by `_` and prefixed to avoid collisions (for example, `CPS_FOO_H`).
- **Header include path:** Because `Makefile` passes `-Iinclude`, generated `.c` files include the header by filename only: `#include "<name>.h"`.
- C++ source/header pairs follow the same include-path rule using the `.hpp` filename.

### 3. Switching Between Source and Header (`cps.switchHeaderSource`)

- Check the currently active editor file:
- If active file is `src/<name>.c`, target `include/<name>.h`.
- If active file is `include/<name>.h`, target `src/<name>.c`.
- If active file is `src/<name>.cpp`, target `include/<name>.hpp`; if active file is an `.hpp`, target its matching `.cpp`.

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

The C++ Makefile uses `CXX = g++`, `CXXFLAGS = -std=c++17 -Wall -Wextra -Wpedantic -Iinclude`, and `SRC = $(wildcard src/*.cpp)`.
