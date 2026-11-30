import { FormQuestionBlueprint, PreLaunchScriptConfig } from '../data/bookContent';

export interface GoogleFormInfo {
  title: string;
  description?: string;
  documentTitle?: string;
}

export interface GoogleFormQuestionOption {
  value: string;
}

export interface GoogleFormItem {
  itemId?: string;
  title?: string;
  description?: string;
  questionItem?: {
    question?: {
      questionId?: string;
      required?: boolean;
      textQuestion?: {
        paragraph?: boolean;
      };
      choiceQuestion?: {
        type?: 'RADIO' | 'CHECKBOX' | 'DROP_DOWN';
        options?: GoogleFormQuestionOption[];
      };
    };
  };
}

export interface GoogleFormResource {
  formId: string;
  info: GoogleFormInfo;
  responderUri?: string;
  linkedSheetId?: string;
  items?: GoogleFormItem[];
}

export interface GoogleFormAnswer {
  questionId: string;
  textAnswers?: {
    answers?: Array<{ value: string }>;
  };
}

export interface GoogleFormResponse {
  responseId: string;
  createTime: string;
  lastSubmittedTime: string;
  respondentEmail?: string;
  answers?: Record<string, GoogleFormAnswer>;
}

export class GoogleFormsApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'GoogleFormsApiError';
    this.status = status;
  }
}

async function handleApiResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      data?.error?.message ||
      `Erro na API do Google Forms (HTTP ${res.status}).`;
    throw new GoogleFormsApiError(message, res.status);
  }
  return data as T;
}

function buildItemRequest(question: FormQuestionBlueprint, index: number) {
  const baseQuestion: Record<string, unknown> = {
    required: question.required,
  };

  if (question.type === 'RADIO') {
    baseQuestion.choiceQuestion = {
      type: 'RADIO',
      options: (question.options ?? []).map((opt) => ({ value: opt })),
    };
  } else {
    baseQuestion.textQuestion = {
      paragraph: question.type === 'PARAGRAPH',
    };
  }

  return {
    createItem: {
      item: {
        title: question.title,
        description: question.description || '',
        questionItem: {
          question: baseQuestion,
        },
      },
      location: { index },
    },
  };
}

export async function createPreLaunchForm(
  accessToken: string,
  config: PreLaunchScriptConfig
): Promise<GoogleFormResource> {
  const createRes = await fetch('https://forms.googleapis.com/v1/forms', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      info: {
        title: config.formTitle,
        documentTitle: config.formTitle,
      },
    }),
  });

  const createdForm = await handleApiResponse<GoogleFormResource>(createRes);
  const safeFormId = encodeURIComponent(createdForm.formId.trim());

  const requests: Array<Record<string, unknown>> = [
    {
      updateFormInfo: {
        info: {
          title: config.formTitle,
          description: config.welcomeText,
        },
        updateMask: 'title,description',
      },
    },
    ...config.questions.map((q, idx) => buildItemRequest(q, idx)),
  ];

  const batchRes = await fetch(
    `https://forms.googleapis.com/v1/forms/${safeFormId}:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        includeFormInResponse: true,
        requests,
      }),
    }
  );

  const batchData = await handleApiResponse<{ form: GoogleFormResource }>(
    batchRes
  );
  return batchData.form;
}

export async function updateExistingForm(
  accessToken: string,
  formId: string,
  config: PreLaunchScriptConfig,
  existingItemCount: number
): Promise<GoogleFormResource> {
  const safeFormId = encodeURIComponent(formId.trim());

  const deleteRequests: Array<Record<string, unknown>> = [];
  for (let i = existingItemCount - 1; i >= 0; i--) {
    deleteRequests.push({
      deleteItem: {
        location: { index: i },
      },
    });
  }

  const requests: Array<Record<string, unknown>> = [
    ...deleteRequests,
    {
      updateFormInfo: {
        info: {
          title: config.formTitle,
          description: config.welcomeText,
        },
        updateMask: 'title,description',
      },
    },
    ...config.questions.map((q, idx) => buildItemRequest(q, idx)),
  ];

  const batchRes = await fetch(
    `https://forms.googleapis.com/v1/forms/${safeFormId}:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        includeFormInResponse: true,
        requests,
      }),
    }
  );

  const batchData = await handleApiResponse<{ form: GoogleFormResource }>(
    batchRes
  );
  return batchData.form;
}

export async function getFormDetails(
  accessToken: string,
  formId: string
): Promise<GoogleFormResource> {
  const safeFormId = encodeURIComponent(formId.trim());
  const res = await fetch(
    `https://forms.googleapis.com/v1/forms/${safeFormId}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  return handleApiResponse<GoogleFormResource>(res);
}

export async function getFormResponses(
  accessToken: string,
  formId: string
): Promise<GoogleFormResponse[]> {
  const safeFormId = encodeURIComponent(formId.trim());
  const res = await fetch(
    `https://forms.googleapis.com/v1/forms/${safeFormId}/responses`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  const data = await handleApiResponse<{ responses?: GoogleFormResponse[] }>(
    res
  );
  return data.responses ?? [];
}

export function extractFormIdFromInput(input: string): {
  formId: string | null;
  error?: string;
} {
  const trimmed = input.trim();
  if (!trimmed) {
    return { formId: null, error: 'Informe o ID ou link de edição do Google Forms.' };
  }

  if (trimmed.includes('/forms/d/e/')) {
    return {
      formId: null,
      error:
        'Esse é o link público de resposta (/d/e/...). Para conectar via API, cole o link de edição (/forms/d/ID_DO_FORM/edit) ou o ID do formulário.',
    };
  }

  const urlMatch = trimmed.match(/\/forms\/d\/([a-zA-Z0-9_-]+)/);
  if (urlMatch && urlMatch[1]) {
    return { formId: urlMatch[1] };
  }

  if (/^[a-zA-Z0-9_-]{15,}$/.test(trimmed)) {
    return { formId: trimmed };
  }

  return {
    formId: null,
    error: 'Não foi possível identificar um ID válido do Google Forms.',
  };
}
