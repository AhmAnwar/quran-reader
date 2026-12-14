export interface AsbabEntry {
  id: string;
  surahNumber: number;
  ayahs: number[];
  occasions: string[];
}

export interface AsbabDataset {
  sourceTitle: string;
  totalRecords: number;
  entries: AsbabEntry[];
}
