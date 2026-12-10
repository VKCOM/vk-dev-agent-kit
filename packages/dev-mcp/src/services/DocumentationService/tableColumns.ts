import type { DocMethodContents } from '@contracts';
import type { DocumentationLabels } from './labels.js';
import type { TableColumn } from './markdownTable.js';

type MethodParameter = DocMethodContents['params'][number];
type MethodError = DocMethodContents['errors'][number];

function renderParameterDescription(
  parameter: MethodParameter,
  labels: DocumentationLabels,
): string {
  if (!parameter.default_value?.trim()) {
    return parameter.description;
  }

  return `${parameter.description} ${labels.defaultValue}: ${parameter.default_value}.`;
}

export const PARAMETER_TABLE_COLUMNS: TableColumn<MethodParameter>[] = [
  { heading: 'name', getCell: (parameter) => ({ text: parameter.name, inlineCode: true }) },
  { heading: 'type', getCell: (parameter) => ({ text: parameter.type.trim() || '—' }) },
  {
    heading: 'required',
    getCell: (parameter, labels) => ({ text: parameter.is_required ? labels.yes : labels.no }),
  },
  {
    heading: 'description',
    getCell: (parameter, labels) => ({ text: renderParameterDescription(parameter, labels) }),
  },
];

export const ERROR_TABLE_COLUMNS: TableColumn<MethodError>[] = [
  { heading: 'code', getCell: (error) => ({ text: error.title }) },
  { heading: 'description', getCell: (error) => ({ text: error.description }) },
];
