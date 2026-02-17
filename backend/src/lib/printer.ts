import ipp from 'ipp';
import { log } from './logger'

interface IPPFile {
    "operation-attributes-tag": {
        "requesting-user-name": string;
        "job-name": string;
        "document-format": string;
    };
    data: Buffer;
}

async function sendToPrinterRaw(host: string, port: number = 9100, data: Buffer): Promise<void> {
    // RAW TCP print to network printer
    try {
        // @ts-ignore - Bun-specific API
        const socket = await Bun.connect({
            hostname: host,
            port: port,
            socket: {
                // @ts-ignore
                data(socket, data) { }, // Ignore response
                // @ts-ignore
                open(socket) {
                    socket.write(data);
                    socket.flush();
                    socket.end();
                },
                // @ts-ignore
                error(socket, error) {
                    log.error('RAW Socket Error:', error);
                },
            },
        });
        // Allow brief time for socket operations to initiate
        await new Promise(resolve => setTimeout(resolve, 100));
        return;
    } catch (err: unknown) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error'
        log.error(`RAW Print Error to ${host}:${port}:`, err)
        throw new Error(`RAW Print Failed: ${errorMessage}`)
    }
}

async function sendToPrinterIPP(printerName: string, host: string, data: Buffer): Promise<unknown> {
    const printerUrl = `http://${host}:631/printers/${printerName}`;
    const file: IPPFile = {
        "operation-attributes-tag": {
            "requesting-user-name": "JetGest",
            "job-name": "Scontrino",
            "document-format": "application/octet-stream"
        },
        data: data
    };

    return new Promise((resolve, reject) => {
        // @ts-ignore
        const printer = ipp.Printer(printerUrl);
        // @ts-ignore
        printer.execute("Print-Job", file, (err: Error | null, res: any) => {
            if (err) {
                // Connection refused or other network error
                return reject(err);
            }
            // @ts-ignore
            if (res.statusCode !== 'successful-ok' && res.statusCode !== 'successful-ok-ignored-or-substituted-attributes') {
                // @ts-ignore
                return reject(new Error(`IPP Error: ${res.statusCode}`));
            }
            resolve(res);
        });
    });
}

export async function sendToPrinter(printerName: string, host: string, data: string | Buffer): Promise<any> {
    // Ensure data is Buffer
    const bufferData = Buffer.isBuffer(data)
        ? data
        : Buffer.from(data, 'binary');

    // Explicit RAW mode if name is "RAW"
    if (!printerName || printerName.toUpperCase() === 'RAW') {
        return sendToPrinterRaw(host, 9100, bufferData);
    }

    try {
        // IPP print to network printer
        const result = await sendToPrinterIPP(printerName, host, bufferData);
        return result;
    } catch (ippError: unknown) {
        const ippErr = ippError as Error
        console.warn(`IPP print failed (${ippErr.message}). Falling back to RAW TCP...`);
        try {
            await sendToPrinterRaw(host, 9100, bufferData);
            return { success: true, method: 'RAW_FALLBACK' };
        } catch (rawError: unknown) {
            const rawErr = rawError as Error
            console.error('All print methods failed.');
            throw new Error(`Print Failed. IPP: ${ippErr.message}, RAW: ${rawErr.message}`);
        }
    }
}
