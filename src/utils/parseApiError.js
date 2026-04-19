export const parseApiError = (err) => {
    const data = err.response?.data;

    if (data?.errors && typeof data.errors === "object") {
        if (Array.isArray(data.errors)) {
            const mapped = {};
            data.errors.forEach((item) => {
                if (item?.field && item?.message) {
                    mapped[item.field] = item.message;
                }
            });
            return Object.keys(mapped).length ? mapped : { general: data.message || "Validation failed" };
        }
        return data.errors;
    }

    if (Array.isArray(data?.message)) {
        const mapped = {};
        data.message.forEach((item) => {
            if (item?.field && item?.message) {
                mapped[item.field] = item.message;
            }
        });
        return Object.keys(mapped).length ? mapped : { general: data.message.join(", ") };
    }

    if (data?.message && typeof data.message === "string") {
        const mapped = {};
        const parts = data.message.split(",");

        parts.forEach((part) => {
            const [field, msg] = part.split(":").map((s) => s?.trim());

            if (field && msg) {
                mapped[field] = msg;
            } else {
                mapped.general = mapped.general ? `${mapped.general}, ${part.trim()}` : part.trim();
            }
        });

        return Object.keys(mapped).length ? mapped : { general: data.message };
    }

    if (data?.error && typeof data.error === "string") {
        return { general: data.error };
    }

    return { general: data?.message || "Something went wrong" };
};