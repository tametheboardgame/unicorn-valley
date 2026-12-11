import { getBrowserSaveService } from '../save/browserSaveService';
import { PipEggArcService } from './PipEggArc';

let browserService: PipEggArcService | null = null;

export function getBrowserPipEggArcService(): PipEggArcService {
  browserService ??= new PipEggArcService(getBrowserSaveService());
  return browserService;
}
