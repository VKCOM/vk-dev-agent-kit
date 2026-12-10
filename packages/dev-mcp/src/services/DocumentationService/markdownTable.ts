import type { DocumentationLabels } from './labels.js';

export interface MarkdownCell {
  text: string;
  inlineCode?: boolean;
}

export interface TableColumn<Row> {
  heading: keyof DocumentationLabels['tableHeaders'];
  getCell(row: Row, labels: DocumentationLabels): MarkdownCell;
}

const LINE_BREAK_PATTERN = /\r?\n/g;
const TABLE_SEPARATOR_PATTERN = /\|/g;
const BACKTICK_PATTERN = /`/g;

function escapeTableCell(value: string): string {
  return value.replace(LINE_BREAK_PATTERN, ' ').replace(TABLE_SEPARATOR_PATTERN, '\\|').trim();
}

function renderCell(cell: MarkdownCell): string {
  const text = escapeTableCell(cell.text);

  if (cell.inlineCode) {
    return `\`${text.replace(BACKTICK_PATTERN, '&#96;')}\``;
  }

  return text;
}

function renderRow(cells: string[]): string {
  return `| ${cells.join(' | ')} |`;
}

export function renderMarkdownTable<Row>(
  rows: Row[],
  columns: TableColumn<Row>[],
  labels: DocumentationLabels,
): string {
  if (rows.length === 0) {
    return '';
  }

  const headings = columns.map((column) => labels.tableHeaders[column.heading]);
  const separators = columns.map(() => '---');
  const body = rows.map((row) => {
    const cells = columns.map((column) => renderCell(column.getCell(row, labels)));
    return renderRow(cells);
  });

  return [renderRow(headings), renderRow(separators), ...body].join('\n');
}
