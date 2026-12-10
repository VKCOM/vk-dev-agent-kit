export interface DocumentationLabels {
  sections: {
    parameters: string;
    errors: string;
    result: string;
  };
  tableHeaders: {
    name: string;
    type: string;
    required: string;
    description: string;
    code: string;
  };
  yes: string;
  no: string;
  defaultValue: string;
  movedPage: string;
}

const ENGLISH_LABELS: DocumentationLabels = {
  sections: {
    parameters: 'Parameters',
    errors: 'Errors',
    result: 'Result',
  },
  tableHeaders: {
    name: 'Name',
    type: 'Type',
    required: 'Required',
    description: 'Description',
    code: 'Code',
  },
  yes: 'yes',
  no: 'no',
  defaultValue: 'Default',
  movedPage: 'This page has moved. Current location',
};

const RUSSIAN_LABELS: DocumentationLabels = {
  sections: {
    parameters: 'Параметры',
    errors: 'Ошибки',
    result: 'Результат',
  },
  tableHeaders: {
    name: 'Имя',
    type: 'Тип',
    required: 'Обязателен',
    description: 'Описание',
    code: 'Код',
  },
  yes: 'да',
  no: 'нет',
  defaultValue: 'По умолчанию',
  movedPage: 'Страница перемещена, актуальный адрес',
};

export function getDocumentationLabels(language: string): DocumentationLabels {
  if (language === 'ru') {
    return RUSSIAN_LABELS;
  }

  return ENGLISH_LABELS;
}
