import { BaseRepository } from "./BaseRepository.js";
import { EmployeeModel } from "../models/Employee.model.js";

export class EmployeeRepository extends BaseRepository {
  constructor() {
    super(EmployeeModel);
  }
}
