# cps

cps (C Project Scaffold) is a VS Code extension for scaffolding C projects, generating project structures, and creating C source and header files templates.

## Commands

Open the Command Palette and run one of these commands:

- **CPS: Initialize C Project** creates `src/main.c`, `include/`, `build/`, a C11 `Makefile`, and `.gitignore` in the active workspace folder. If any target already exists, choose **Overwrite**, **Merge**, or cancel. Merge keeps existing files and adds the required `build/` and `app` ignore entries when needed.
- **CPS: Create Source File** creates `src/<name>.c`.
- **CPS: Create Header File** creates `include/<name>.h` with an include guard.
- **CPS: Create Source & Header Pair** creates both files and includes the header by filename in the source.
- **CPS: Switch Source / Header** opens the matching counterpart when it exists.

Names may include the expected `.c` or `.h` extension. File paths and traversal names are rejected. Creating a file that already exists prompts before replacing it.

## Development

Run the focused unit tests with `npm test`. The extension uses only the VS Code API at runtime and Node's built-in test runner for its core behavior.

## License

MIT
