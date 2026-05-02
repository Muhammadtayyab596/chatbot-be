import { Schema, model, Document as MDocument } from 'mongoose';

export interface IDocChunk extends MDocument {
  source: string;
  chunkIndex: number;
  text: string;
  embedding: number[];
  createdAt: Date;
}

const docSchema = new Schema<IDocChunk>(
  {
    source: { type: String, required: true, index: true },
    chunkIndex: { type: Number, required: true },
    text: { type: String, required: true },
    embedding: { type: [Number], required: true },
  },
  { timestamps: true }
);

export const DocChunk = model<IDocChunk>('DocChunk', docSchema);
