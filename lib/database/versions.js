const versions = new Map();
export const versionOf = (Model) => versions.get(Model) || 0;
export const bumpVersion = (Model) => versions.set(Model, versionOf(Model) + 1);
