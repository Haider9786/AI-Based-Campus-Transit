declare module 'expo-file-system' {
  export const documentDirectory: string;
  
  export enum EncodingType {
    UTF8 = 'utf8',
    Base64 = 'base64',
  }
  
  export interface FileSystemResult {
    uri: string;
    exists: boolean;
    size?: number;
    modificationTime?: number;
    md5?: string;
  }
  
  export function writeAsStringAsync(
    fileUri: string,
    contents: string,
    options?: {
      encoding?: EncodingType;
    }
  ): Promise<void>;
  
  export function readAsStringAsync(
    fileUri: string,
    options?: {
      encoding?: EncodingType;
    }
  ): Promise<string>;
  
  export function getInfoAsync(fileUri: string): Promise<FileSystemResult>;
  
  export function deleteAsync(fileUri: string): Promise<void>;
  
  export function makeDirectoryAsync(fileUri: string): Promise<void>;
  
  export function copyAsync(options: {
    from: string;
    to: string;
  }): Promise<void>;
  
  export function moveAsync(options: {
    from: string;
    to: string;
  }): Promise<void>;
}
