#!/usr/bin/env python3
"""16 KB page-size check for an AAB/APK (Google Play requirement for targetSdk 35+).

Every native ELF PT_LOAD segment must declare p_align >= 16384. Any stored
(uncompressed) .so in an APK must also begin at a 16 KB-aligned ZIP offset.
"""
import struct
import sys
import zipfile

PAGE = 16384


def elf_load_aligns(data):
    if data[:4] != b"\x7fELF":
        return None
    is64 = data[4] == 2
    endian = "<" if data[5] == 1 else ">"
    if is64:
        phoff = struct.unpack_from(endian + "Q", data, 32)[0]
        phentsize, phnum = struct.unpack_from(endian + "HH", data, 54)
        align_off, align_fmt = 48, "Q"
    else:
        phoff = struct.unpack_from(endian + "I", data, 28)[0]
        phentsize, phnum = struct.unpack_from(endian + "HH", data, 42)
        align_off, align_fmt = 28, "I"
    aligns = []
    for i in range(phnum):
        off = phoff + i * phentsize
        p_type = struct.unpack_from(endian + "I", data, off)[0]
        if p_type == 1:
            aligns.append(struct.unpack_from(endian + align_fmt, data, off + align_off)[0])
    return aligns


def main(path):
    fails = []
    with zipfile.ZipFile(path) as archive:
        native_libs = [entry for entry in archive.infolist() if entry.filename.endswith(".so")]
        if not native_libs:
            print(f"{path}: no native .so shipped; 16 KB native-library check is N/A")
            return 0
        for entry in native_libs:
            aligns = elf_load_aligns(archive.read(entry.filename))
            if aligns is None:
                fails.append(f"{entry.filename}: not an ELF file")
                continue
            bad = [align for align in aligns if align < PAGE]
            if bad:
                fails.append(f"{entry.filename}: PT_LOAD p_align {bad} < {PAGE}")
            if entry.compress_type == zipfile.ZIP_STORED:
                data_offset = entry.header_offset + 30 + len(entry.filename.encode()) + len(entry.extra)
                if data_offset % PAGE:
                    fails.append(f"{entry.filename}: stored at unaligned ZIP offset {data_offset}")
            print(f"{entry.filename}: PT_LOAD aligns={aligns}")
    if fails:
        print("FAIL:", *fails, sep="\n")
        return 1
    print("OK: all native .so files are 16 KB compatible")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
