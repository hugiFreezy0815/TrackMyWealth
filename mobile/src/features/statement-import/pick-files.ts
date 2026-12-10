import * as DocumentPicker from 'expo-document-picker';

import type { StatementFile } from './model';

/** The extension check in statementFileError decides whether an individual file is supported. */
const PICKER_TYPES = [
  'text/csv',
  'text/comma-separated-values', // Android Downloads labels CSV files this way (#636).
  'text/plain',
  'text/xml',
  'application/xml',
  'application/pdf',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/zip',
  'application/octet-stream',
];

export async function pickStatementFiles(multiple: boolean): Promise<StatementFile[]> {
  const result = await DocumentPicker.getDocumentAsync({
    type: PICKER_TYPES,
    copyToCacheDirectory: true,
    multiple,
  });
  if (result.canceled) return [];
  return result.assets.map((asset) => ({
    name: asset.name,
    uri: asset.uri,
    size: asset.size ?? null,
    mimeType: asset.mimeType,
    webFile: asset.file,
  }));
}
