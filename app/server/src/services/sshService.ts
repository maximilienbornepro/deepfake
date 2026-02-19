import { NodeSSH } from 'node-ssh';
import { config } from '../config/index.js';
import fs from 'fs';
import path from 'path';

export class SSHService {
  private ssh: NodeSSH;
  private connected: boolean = false;

  constructor() {
    this.ssh = new NodeSSH();
  }

  async connect(): Promise<void> {
    if (this.connected) return;

    const [username, host] = config.runpod.host.split('@');

    await this.ssh.connect({
      host,
      username,
      privateKeyPath: config.runpod.sshKeyPath,
      readyTimeout: 30000,
    });

    this.connected = true;
    console.log('[SSH] Connected to RunPod');
  }

  async disconnect(): Promise<void> {
    if (this.connected) {
      this.ssh.dispose();
      this.connected = false;
      console.log('[SSH] Disconnected from RunPod');
    }
  }

  async exec(command: string, options?: { cwd?: string }): Promise<{ stdout: string; stderr: string }> {
    await this.connect();

    const result = await this.ssh.execCommand(command, {
      cwd: options?.cwd,
    });

    return {
      stdout: result.stdout,
      stderr: result.stderr,
    };
  }

  async uploadFile(localPath: string, remotePath: string): Promise<void> {
    await this.connect();

    await this.ssh.putFile(localPath, remotePath);
    console.log(`[SSH] Uploaded ${localPath} -> ${remotePath}`);
  }

  async downloadFile(remotePath: string, localPath: string): Promise<void> {
    await this.connect();

    // Ensure local directory exists
    const localDir = path.dirname(localPath);
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }

    await this.ssh.getFile(localPath, remotePath);
    console.log(`[SSH] Downloaded ${remotePath} -> ${localPath}`);
  }

  async fileExists(remotePath: string): Promise<boolean> {
    const result = await this.exec(`test -f "${remotePath}" && echo "exists" || echo "not_found"`);
    return result.stdout.trim() === 'exists';
  }

  async readFile(remotePath: string): Promise<string> {
    const result = await this.exec(`cat "${remotePath}"`);
    return result.stdout;
  }

  async tailFile(remotePath: string, lines: number = 50): Promise<string> {
    const result = await this.exec(`tail -n ${lines} "${remotePath}" 2>/dev/null || echo ""`);
    return result.stdout;
  }

  async checkGpuUsage(): Promise<{ utilization: string; memoryUsed: string }> {
    const result = await this.exec('nvidia-smi --query-gpu=utilization.gpu,memory.used --format=csv,noheader');
    const [utilization, memoryUsed] = result.stdout.trim().split(', ');
    return { utilization, memoryUsed };
  }

  async listFiles(remotePath: string): Promise<string[]> {
    const result = await this.exec(`ls -1 "${remotePath}" 2>/dev/null || echo ""`);
    return result.stdout.trim().split('\n').filter(f => f);
  }

  async deleteFile(remotePath: string): Promise<void> {
    await this.exec(`rm -f "${remotePath}"`);
  }

  isConnected(): boolean {
    return this.connected;
  }
}

// Singleton instance
export const sshService = new SSHService();
