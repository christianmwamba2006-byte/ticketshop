USE ticket_shop;

ALTER TABLE generation_batches
    MODIFY token_width_mm DECIMAL(6,2) NOT NULL,
    MODIFY token_height_mm DECIMAL(6,2) NOT NULL;
