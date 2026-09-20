import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPage } from "../services/pageservice";

function CreatePage() {
    const navigate = useNavigate();

    const [title, setTitle] = useState("");
    const [slug, setSlug] = useState("");

    async function handleSubmit(
        event: React.FormEvent
    ) {
        event.preventDefault();

        try {
            await createPage({
                title,
                slug,
                status: "draft",
                content: {
                    sections: [],
                },
            });

            navigate("/pages");
        } catch (error) {
            console.error(error);
        }
    }

    return (
        <div>
            <h1>Create Page</h1>

            <form onSubmit={handleSubmit}>

                <div>
                    <label>
                        Title
                    </label>

                    <input
                        value={title}
                        onChange={(e) =>
                            setTitle(e.target.value)
                        }
                        required
                    />
                </div>

                <div>
                    <label>
                        Slug
                    </label>

                    <input
                        value={slug}
                        onChange={(e) =>
                            setSlug(e.target.value)
                        }
                    />
                </div>

                <button type="submit">
                    Create Page
                </button>

            </form>
        </div>
    );
}

export default CreatePage;