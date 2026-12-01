-- AlterTable
ALTER TABLE "demo_workspace" ADD COLUMN     "dataPreset" VARCHAR(16) NOT NULL DEFAULT 'complete';


ALTER TABLE demo_workspace ADD CONSTRAINT demo_data_preset_check CHECK ("dataPreset" IN ('complete', 'empty', 'partial'));
