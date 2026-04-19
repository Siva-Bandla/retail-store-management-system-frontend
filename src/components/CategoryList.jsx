import React, { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import API from "../services/api";
import OfflineFallback from "./OfflineFallback";
import { useOffline } from "../context/OfflineContext";

function CategoryList() {
    const [categories, setCategories] = useState([]);
    const [loadError, setLoadError] = useState("");
    const { isOffline } = useOffline();

    useEffect(() => {
        const fetchCategories = async () => {
            setLoadError("");
            try {
                const res = await API.get("/categories");
                setCategories(res.data || []);
            } catch (err) {
                console.error("Category list load failed:", err);
                setLoadError("Unable to load categories while backend is unavailable.");
            }
        };

        fetchCategories();
    }, []);

    if (isOffline || loadError) {
        return <OfflineFallback message={loadError || "Categories unavailable while backend is unplugged."} />;
    }

    return (
        <div>
            <h2>Categories</h2>
            <ul>
                {categories.map(c => (
                    <li key={c.id}>
                      <NavLink to={`/products/category/${c.id}`}>
                        {c.name} - {c.description}
                      </NavLink>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default CategoryList;
