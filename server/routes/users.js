import express from "express";
import { supabaseAdmin } from "../supabaseAdmin.js";

const router = express.Router();

router.post("/invite", async (req, res) => {

    const {
        full_name,
        email,
        phone,
        role,
        created_by
    } = req.body;

    try {

        const { data, error } =
            await supabaseAdmin.auth.admin.inviteUserByEmail(email);

        if (error)
            return res.status(400).json(error);

        const authId = data.user.id;

        const { error: dbError } =
            await supabaseAdmin
                .from("app_users")
                .insert({

                    auth_id: authId,

                    full_name,

                    email,

                    phone,

                    role,

                    invite_pending: true,

                    is_active: true,

                    created_by

                });

        if (dbError)
            return res.status(400).json(dbError);

        res.json({

            success: true

        });

    } catch (err) {

        res.status(500).json({

            error: err.message

        });

    }

});

export default router;