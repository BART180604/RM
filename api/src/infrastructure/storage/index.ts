export interface ObjectStorage {
  put(key: string, body: Buffer, contentType: string): Promise<string>
  getUrl(key: string): string
}
