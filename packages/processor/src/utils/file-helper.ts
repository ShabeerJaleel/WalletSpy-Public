import fs from 'fs';
import path from 'path';

export class FileHelper {
    private static baseDir = './logs/events';

    private static ensureDirectoryExists(): void {
        if (!fs.existsSync(this.baseDir)) {
            fs.mkdirSync(this.baseDir, { recursive: true });
        }
    }

    static async save(filename: string, data: any): Promise<void> {
        try {
                this.ensureDirectoryExists();
                const filePath = path.join(this.baseDir, filename);
               
            await fs.promises.writeFile(
                filePath, 
                JSON.stringify(data, null, 2)
            );
        } catch (error) {
            console.error(`Failed to save event to file ${filename}:`, error);
            throw error;
        }
    }
}
