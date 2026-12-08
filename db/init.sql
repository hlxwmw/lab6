-- Скрипт ініціалізації бази. Образ postgres виконує його ЛИШЕ при першому
-- запуску, коли том з даними ще порожній.

CREATE TABLE IF NOT EXISTS links (
    -- внутрішній ключ; назовні не показується, клієнт працює з code
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    -- короткий код (згенерований або alias); унікальний, регістр має значення
    code        VARCHAR(32)  NOT NULL,

    -- оригінальна адреса (лише http/https, до 2048 символів)
    url         TEXT         NOT NULL,

    -- лічильник переходів; змінюється лише сервером
    clicks      BIGINT       NOT NULL DEFAULT 0,

    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT links_code_unique  UNIQUE (code),
    CONSTRAINT links_code_format  CHECK (code ~ '^[A-Za-z0-9_-]{3,32}$'),
    CONSTRAINT links_url_scheme   CHECK (url ~* '^https?://'),
    CONSTRAINT links_url_length   CHECK (char_length(url) <= 2048),
    CONSTRAINT links_clicks_nonneg CHECK (clicks >= 0)
);

-- пошук уже існуючого посилання на ту саму адресу (повторне скорочення)
CREATE INDEX IF NOT EXISTS links_url_idx ON links (url);
