import { BaseRepository } from "./BaseRepository.js";
import { CallLogModel } from "../models/CallLog.model.js";

export class CallRepository extends BaseRepository {
  constructor() {
    super(CallLogModel);
  }
}
