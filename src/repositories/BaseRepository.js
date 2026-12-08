export class BaseRepository {
  constructor(model) {
    if (!model) {
      throw new Error("BaseRepository requires a Mongoose model instance");
    }
    this.model = model;
  }

  async findAll(filter = {}, sort = { createdAt: -1 }) {
    const docs = await this.model.find(filter).sort(sort);
    return docs.map((d) => d.toJSON());
  }

  async findById(id) {
    const doc = await this.model.findOne({ id });
    return doc ? doc.toJSON() : null;
  }

  async findOne(filter = {}) {
    const doc = await this.model.findOne(filter);
    return doc ? doc.toJSON() : null;
  }

  async create(data) {
    const doc = await this.model.create(data);
    return doc.toJSON();
  }

  async updateById(id, patch) {
    const doc = await this.model.findOneAndUpdate(
      { id },
      { $set: patch },
      { new: true, runValidators: true }
    );
    return doc ? doc.toJSON() : null;
  }

  async deleteById(id) {
    const doc = await this.model.findOneAndDelete({ id });
    return doc ? doc.toJSON() : null;
  }

  async count(filter = {}) {
    return this.model.countDocuments(filter);
  }
}
