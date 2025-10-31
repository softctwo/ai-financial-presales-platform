import mammoth from "mammoth";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");

export interface DocumentChunk {
  chunkIndex: number;
  chunkText: string;
  metadata: {
    pageNumber?: number;
    section?: string;
    [key: string]: any;
  };
  tokenCount: number;
}

export interface ProcessedDocument {
  fullText: string;
  chunks: DocumentChunk[];
  metadata: {
    pageCount?: number;
    wordCount: number;
    [key: string]: any;
  };
}

export class DocumentProcessor {
  private chunkSize: number;
  private chunkOverlap: number;

  constructor(chunkSize: number = 1000, chunkOverlap: number = 200) {
    this.chunkSize = chunkSize;
    this.chunkOverlap = chunkOverlap;
  }

  async extractTextFromPDF(buffer: Buffer): Promise<{ text: string; pageCount: number }> {
    try {
      const data = await pdfParse(buffer);
      return {
        text: data.text,
        pageCount: data.numpages,
      };
    } catch (error) {
      throw new Error(`PDF解析失败: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async extractTextFromWord(buffer: Buffer): Promise<{ text: string }> {
    try {
      const result = await mammoth.extractRawText({ buffer });
      return {
        text: result.value,
      };
    } catch (error) {
      throw new Error(`Word文档解析失败: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async extractTextFromTxt(buffer: Buffer): Promise<{ text: string }> {
    try {
      const text = buffer.toString("utf-8");
      return { text };
    } catch (error) {
      throw new Error(`文本文件解析失败: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async processDocument(buffer: Buffer, fileType: string): Promise<ProcessedDocument> {
    let fullText: string;
    let metadata: {
      pageCount?: number;
      wordCount: number;
      [key: string]: any;
    };

    switch (fileType.toLowerCase()) {
      case "pdf": {
        const pdfResult = await this.extractTextFromPDF(buffer);
        fullText = pdfResult.text;
        const words = fullText.split(/\s+/).filter(w => w.length > 0);
        metadata = {
          pageCount: pdfResult.pageCount,
          wordCount: words.length,
        };
        break;
      }
      case "docx":
      case "doc": {
        const wordResult = await this.extractTextFromWord(buffer);
        fullText = wordResult.text;
        const words = fullText.split(/\s+/).filter(w => w.length > 0);
        metadata = {
          wordCount: words.length,
        };
        break;
      }
      case "txt": {
        const txtResult = await this.extractTextFromTxt(buffer);
        fullText = txtResult.text;
        const words = fullText.split(/\s+/).filter(w => w.length > 0);
        metadata = {
          wordCount: words.length,
        };
        break;
      }
      default:
        throw new Error(`不支持的文件类型: ${fileType}`);
    }

    const chunks = this.chunkText(fullText);

    return {
      fullText,
      chunks,
      metadata,
    };
  }

  private chunkText(text: string): DocumentChunk[] {
    const chunks: DocumentChunk[] = [];
    const sentences = this.splitIntoSentences(text);
    
    let currentChunk = "";
    let chunkIndex = 0;

    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i];
      const potentialChunk = currentChunk + " " + sentence;

      if (potentialChunk.length > this.chunkSize && currentChunk.length > 0) {
        chunks.push({
          chunkIndex,
          chunkText: currentChunk.trim(),
          metadata: {},
          tokenCount: this.estimateTokenCount(currentChunk),
        });
        chunkIndex++;

        const overlapText = this.getOverlapText(currentChunk);
        currentChunk = overlapText + " " + sentence;
      } else {
        currentChunk = potentialChunk;
      }
    }

    if (currentChunk.trim().length > 0) {
      chunks.push({
        chunkIndex,
        chunkText: currentChunk.trim(),
        metadata: {},
        tokenCount: this.estimateTokenCount(currentChunk),
      });
    }

    return chunks;
  }

  private splitIntoSentences(text: string): string[] {
    const sentenceEndings = /([。！？.!?][\s\n]*)/g;
    const sentences = text.split(sentenceEndings).filter(s => s.trim().length > 0);
    
    const result: string[] = [];
    for (let i = 0; i < sentences.length; i += 2) {
      const sentence = sentences[i];
      const ending = sentences[i + 1] || "";
      result.push((sentence + ending).trim());
    }
    
    return result.filter(s => s.length > 0);
  }

  private getOverlapText(text: string): string {
    if (text.length <= this.chunkOverlap) {
      return text;
    }
    return text.slice(-this.chunkOverlap);
  }

  private estimateTokenCount(text: string): number {
    const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
    const englishWords = text.split(/\s+/).filter(w => /^[a-zA-Z0-9]+$/.test(w)).length;
    
    return Math.ceil(chineseChars * 1.5 + englishWords);
  }
}
