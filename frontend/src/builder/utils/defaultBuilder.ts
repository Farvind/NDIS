import type { PageBuilderData } from "../types/builder";
import { createId } from "./createID";

export function createDefaultBuilder(): PageBuilderData {
    return {
        sections: [
            {
                id: createId("section"),

                rows: [
                    {
                        id: createId("row"),

                        columns: [
                            {
                                id: createId("column"),
                                width: 100,

                                widgets: [
                                    {
                                        id: createId("widget"),

                                        type: "heading",

                                        content: {
                                            text: "Welcome to WestCoastDWA",
                                        },

                                        styles: {
                                            fontSize: 42,
                                            fontWeight: 700,
                                            textAlign: "center",
                                            color: "#222222",
                                        },
                                    },
                                ],
                            },
                        ],
                    },
                ],

                styles: {
                    backgroundColor: "#ffffff",
                    paddingTop: 60,
                    paddingBottom: 60,
                    paddingLeft: 30,
                    paddingRight: 30,
                },
            },
        ],
    };
}