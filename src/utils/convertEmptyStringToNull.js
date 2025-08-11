// Helper function to convert empty strings to null for ObjectId fields
export const convertEmptyStringToNull = (value) => (value === "" ? null : value);
