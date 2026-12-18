"use strict";

// ========================================
// OmniWork v0.5.0
// Native ZIP Archive Engine
// ========================================

const ZipEngine = (() => {

    const encoder = new TextEncoder();

    // CRC32 Lookup Table

    const crcTable = new Uint32Array(256);

    for (let i = 0; i < 256; i++) {

        let value = i;

        for (let j = 0; j < 8; j++) {

            value = value & 1

                ? 0xEDB88320 ^ (value >>> 1)

                : value >>> 1;
        }

        crcTable[i] = value >>> 0;
    }

    // File Integrity Checksum

    function crc32(data) {

        let crc = 0xFFFFFFFF;

        for (let i = 0; i < data.length; i++) {

            crc = crcTable[
                (crc ^ data[i]) & 0xFF
            ] ^ (crc >>> 8);
        }

        return (crc ^ 0xFFFFFFFF) >>> 0;
    }

    // ZIP Date and Time

    function getDosDateTime() {

        const now = new Date();

        const year = Math.min(
            2107,
            Math.max(1980, now.getFullYear())
        );

        const time =
            (now.getHours() << 11) |
            (now.getMinutes() << 5) |
            (now.getSeconds() >> 1);

        const date =
            ((year - 1980) << 9) |
            ((now.getMonth() + 1) << 5) |
            now.getDate();

        return { time, date };
    }

    // Create Binary Header

    function createHeader(size) {

        const bytes = new Uint8Array(size);

        const view = new DataView(bytes.buffer);

        return { bytes, view };
    }

    // Main Archive Builder

    async function createZip(files) {

        if (!Array.isArray(files) || files.length === 0) {

            throw new Error(
                "No files available for ZIP creation."
            );
        }

        if (files.length > 65535) {

            throw new Error("Too many files.");
        }

        const MAX_ARCHIVE_SIZE = 200 * 1024 * 1024;

        const localParts = [];

        const centralParts = [];

        let offset = 0;

        let centralSize = 0;

        const { time, date } = getDosDateTime();

        // Process Archive Entries

        for (const file of files) {

            if (!(file.blob instanceof Blob)) {

                throw new Error("Invalid file data.");
            }

            const safeName = String(file.name)
                .replace(/[\\/:*?"<>|\x00-\x1F]/g, "_");

            const name = encoder.encode(safeName);

            if (
                name.length === 0 ||
                name.length > 65535 ||
                safeName === "." ||
                safeName === ".."
            ) {

                throw new Error("Invalid file name.");
            }

            if (
                offset + centralSize +
                file.blob.size +
                76 + name.length * 2 + 22
                > MAX_ARCHIVE_SIZE
            ) {

                throw new Error(
                    "Maximum ZIP size is 200 MB."
                );
            }

            const data = new Uint8Array(
                await file.blob.arrayBuffer()
            );

            const checksum = crc32(data);

            const size = data.length;

            // Local File Header

            const local = createHeader(30);

            local.view.setUint32(0, 0x04034B50, true);

            local.view.setUint16(4, 20, true);

            local.view.setUint16(6, 0x0800, true);

            local.view.setUint16(8, 0, true);

            local.view.setUint16(10, time, true);

            local.view.setUint16(12, date, true);

            local.view.setUint32(14, checksum, true);

            local.view.setUint32(18, size, true);

            local.view.setUint32(22, size, true);

            local.view.setUint16(26, name.length, true);

            local.view.setUint16(28, 0, true);

            localParts.push(
                local.bytes,
                name,
                file.blob
            );

            // Central Directory Header

            const central = createHeader(46);

            central.view.setUint32(
                0,
                0x02014B50,
                true
            );

            central.view.setUint16(4, 20, true);

            central.view.setUint16(6, 20, true);

            central.view.setUint16(8, 0x0800, true);

            central.view.setUint16(10, 0, true);

            central.view.setUint16(12, time, true);

            central.view.setUint16(14, date, true);

            central.view.setUint32(16, checksum, true);

            central.view.setUint32(20, size, true);

            central.view.setUint32(24, size, true);

            central.view.setUint16(
                28,
                name.length,
                true
            );

            central.view.setUint32(42, offset, true);

            centralParts.push(
                central.bytes,
                name
            );

            centralSize += 46 + name.length;

            offset += 30 + name.length + size;
        }

        // End of Central Directory

        const end = createHeader(22);

        end.view.setUint32(0, 0x06054B50, true);

        end.view.setUint16(8, files.length, true);

        end.view.setUint16(10, files.length, true);

        end.view.setUint32(12, centralSize, true);

        end.view.setUint32(16, offset, true);

        // Return Final ZIP Archive

        return new Blob(

            [
                ...localParts,
                ...centralParts,
                end.bytes
            ],

            {
                type: "application/zip"
            }
        );
    }

    return {
        createZip
    };

})();