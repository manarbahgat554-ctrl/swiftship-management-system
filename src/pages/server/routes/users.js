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

    console.log("========== INVITE ==========");
    console.log(req.body);

    try {

        const { data, error } =
            await supabaseAdmin.auth.admin.inviteUserByEmail(
                email,
                {
                    redirectTo:
      "https://swiftship-management-system.vercel.app/set-password"
                }
            );

        if (error) {
    console.log("===============");
    console.log("INVITE ERROR");
    console.log(error);
    console.log("message:", error.message);
    console.log("status:", error.status);
    console.log("code:", error.code);
    console.log("===============");

    return res.status(400).json({
        message: error.message,
        status: error.status,
        code: error.code
    });
}

        console.log("INVITE SUCCESS:");
        console.log(data);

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

        if (dbError) {

            console.log("DATABASE ERROR:");
            console.log(dbError);

            return res.status(400).json({
                success: false,
                error: dbError
            });
        }

        return res.json({
            success: true,
            message: "Invitation sent successfully."
        });

    }
    catch (err) {

        console.log("SERVER ERROR:");
        console.log(err);

        return res.status(500).json({
            success: false,
            error: err.message
        });

    }

});

export default router;