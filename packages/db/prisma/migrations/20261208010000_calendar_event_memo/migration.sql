ALTER TABLE calendar_events ADD COLUMN memo text NOT NULL DEFAULT '';
ALTER TABLE calendar_events ADD CONSTRAINT calendar_events_memo_length_check CHECK (char_length(memo) <= 4000);
