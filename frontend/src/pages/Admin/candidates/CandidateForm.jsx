import {
    useEffect,
    useState,
} from "react";

import {
    useForm,
} from "react-hook-form";

import Input
    from "../../../components/common/Input";

import Select
    from "../../../components/common/Select";

import Button
    from "../../../components/common/Button";

import positionService
    from "../../../services/positionService";


export default function CandidateForm({
    initialData = null,
    onSubmit,
    loading,
}) {

    const [
        positions,
        setPositions,
    ] = useState([]);


    const {
        register,
        handleSubmit,
        reset,

        formState: {
            errors,
        },
    } = useForm({

        defaultValues: {

            first_name: "",
            last_name: "",

            gender: "MALE",

            designation: "",

            bio: "",

            manifesto: "",

            position: "",

            photo: null,

            election_symbol: null,

        },

    });


    /*
     * ============================================================
     * LOAD POSITION OPTIONS
     * ============================================================
     */

    useEffect(() => {

        loadPositions();

    }, []);


    /*
     * ============================================================
     * LOAD EDIT DATA
     * ============================================================
     */

    useEffect(() => {

        if (initialData) {

            reset({

                first_name:
                    initialData.first_name || "",

                last_name:
                    initialData.last_name || "",

                gender:
                    initialData.gender || "MALE",

                designation:
                    initialData.designation || "",

                bio:
                    initialData.bio || "",

                manifesto:
                    initialData.manifesto || "",

                position:
                    initialData.position || "",

                /*
                 * File inputs cannot be pre-populated
                 * programmatically.
                 *
                 * If the user does not choose a new file,
                 * the existing backend image remains unchanged.
                 */
                photo: null,

                election_symbol: null,

            });

        }
        else {

            reset({

                first_name: "",
                last_name: "",

                gender: "MALE",

                designation: "",

                bio: "",

                manifesto: "",

                position: "",

                photo: null,

                election_symbol: null,

            });

        }

    }, [
        initialData,
        reset,
    ]);


    /*
     * ============================================================
     * POSITION OPTIONS
     * ============================================================
     */

    const loadPositions = async () => {

        try {

            const data =
                await positionService
                    .getPositionOptions();

            const positionList =
                Array.isArray(data)
                    ? data
                    : [];

            setPositions(

                positionList.map(
                    (item) => ({

                        value: item.id,

                        label:
                            item.election_name
                                ? `${item.title} - ${item.election_name}`
                                : item.title,

                    })
                )

            );

        }
        catch (error) {

            console.error(
                "Unable to load positions:",
                error
            );

            setPositions([]);

        }

    };


    /*
     * ============================================================
     * SUBMIT
     * ============================================================
     */

    const submitForm = (data) => {

        const formData =
            new FormData();


        /*
         * Required / normal text fields
         */

        formData.append(
            "first_name",
            data.first_name || ""
        );

        formData.append(
            "last_name",
            data.last_name || ""
        );

        formData.append(
            "gender",
            data.gender || "OTHER"
        );

        formData.append(
            "designation",
            data.designation || ""
        );

        formData.append(
            "bio",
            data.bio || ""
        );

        formData.append(
            "manifesto",
            data.manifesto || ""
        );

        formData.append(
            "position",
            data.position
        );


        /*
         * Optional photo
         */

        const photo =
            data.photo?.[0];

        if (photo) {

            formData.append(
                "photo",
                photo
            );

        }


        /*
         * Optional election symbol
         */

        const electionSymbol =
            data.election_symbol?.[0];

        if (electionSymbol) {

            formData.append(
                "election_symbol",
                electionSymbol
            );

        }


        onSubmit(
            formData
        );

    };


    /*
     * ============================================================
     * UI
     * ============================================================
     */

    return (

        <form
            onSubmit={
                handleSubmit(
                    submitForm
                )
            }
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        >

            <Input
                label="First Name"
                error={
                    errors
                        .first_name
                        ?.message
                }
                {...register(
                    "first_name",
                    {
                        required:
                            "First name is required",
                    }
                )}
            />


            <Input
                label="Last Name"
                error={
                    errors
                        .last_name
                        ?.message
                }
                {...register(
                    "last_name",
                    {
                        required:
                            "Last name is required",
                    }
                )}
            />


            <Select
                label="Gender"
                {...register(
                    "gender",
                    {
                        required:
                            "Gender is required",
                    }
                )}
                options={[
                    {
                        value: "MALE",
                        label: "Male",
                    },
                    {
                        value: "FEMALE",
                        label: "Female",
                    },
                    {
                        value: "OTHER",
                        label: "Other",
                    },
                ]}
            />


            <Input
                label="Designation"
                {...register(
                    "designation"
                )}
            />


            <Select
                label="Position"
                options={positions}
                error={
                    errors
                        .position
                        ?.message
                }
                {...register(
                    "position",
                    {
                        required:
                            "Position is required",
                    }
                )}
            />
            <div className="min-w-0 sm:col-span-2">

            <div>

                <label className="
                    block
                    font-medium
                    mb-1
                ">
                    Biography
                </label>

                <textarea
                    rows="4"
                    className="
                        w-full
                        border
                        rounded-lg
                        px-4
                        py-2
                    "
                    {...register(
                        "bio"
                    )}
                />

            </div>


            <div>

                <label className="
                    block
                    font-medium
                    mb-1
                ">
                    Manifesto
                </label>

                <textarea
                    rows="4"
                    className="
                        w-full
                        border
                        rounded-lg
                        px-4
                        py-2
                    "
                    {...register(
                        "manifesto"
                    )}
                />

            </div>


            <div>

                <label className="
                    block
                    font-medium
                    mb-1
                ">
                    Profile Photo
                </label>

                <input
                    type="file"
                    accept="image/*"
                    {...register(
                        "photo"
                    )}
                />

                {
                    initialData?.photo && (

                        <p className="
                            text-xs
                            text-gray-500
                            mt-1
                        ">
                            Leave empty to keep
                            the existing photo.
                        </p>

                    )
                }

            </div>


            <div>

                <label className="
                    block
                    font-medium
                    mb-1
                ">
                    Election Symbol
                </label>

                <input
                    type="file"
                    accept="image/*"
                    {...register(
                        "election_symbol"
                    )}
                />

                {
                    initialData
                        ?.election_symbol
                    && (

                        <p className="
                            text-xs
                            text-gray-500
                            mt-1
                        ">
                            Leave empty to keep
                            the existing symbol.
                        </p>

                    )
                }

            </div>


            <Button
                type="submit"
                disabled={loading}
                className="w-full"
            >

                {
                    loading
                        ? "Saving..."
                        : "Save Candidate"
                }

            </Button>
                </div>
        </form>

    );

}