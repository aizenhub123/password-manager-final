import { useContext, useState } from "react";
import { useLoaderData } from "react-router-dom";
import { AuthContext } from "../../Provider/AuthProvider";
import toast from "react-hot-toast";
import { SERVER_URL } from "../../Constants/url";

const Update = () => {
  const { user, setReload } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);
  const loadedItem = useLoaderData();

  const {
    _id,
    platform_name,
    platform_owner,
    platform_password,
    platform_email,
  } = loadedItem;

  const handleUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Get form values
    const form = new FormData(e.currentTarget);
    const platform_name = form.get("platform");
    const platform_owner = form.get("owner");
    const platform_email = form.get("email");
    const platform_password = form.get("password");

    const user_email = user?.email;
    const user_name = user?.displayName;

    if (!platform_name || !platform_owner || !platform_email || !platform_password) {
      toast.error("All fields are required!");
      setLoading(false);
      return;
    }

    if (!_id) {
      toast.error("No item selected to update!");
      setLoading(false);
      return;
    }

    const updateInfo = {
      user_name,
      user_email,
      platform_name,
      platform_owner,
      platform_email,
      platform_password,
    };

    const token = localStorage.getItem("access-token");
    if (!token) {
      toast.error("You are not authenticated. Please login again.");
      setLoading(false);
      return;
    }

    const url = `${SERVER_URL}/updateCredentials/${_id}`;
    console.log("Fetching URL:", url);
    console.log("Payload:", updateInfo);

    try {
      const res = await fetch(url, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updateInfo),
      });

      if (res.status === 404) {
        toast.error("Update API not found (404). Check your backend URL.");
        setLoading(false);
        return;
      }

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`HTTP error! Status: ${res.status}, Message: ${errorText}`);
      }

      const data = await res.json();
      console.log("Server Response:", data);

      if (data.modifiedCount > 0 || data.acknowledged) {
        setReload(true);
        toast.success("Information updated successfully!");
      } else {
        toast("No changes were made.", { icon: "ℹ️" });
      }
    } catch (error) {
      console.error("API Error:", error);
      toast.error("Failed to update. Check console for details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="p-3 border-2">
      <form onSubmit={handleUpdate} noValidate className="container flex flex-col mx-auto space-y-12">
        <fieldset className="grid grid-cols-4 gap-6 p-6 rounded-md shadow-sm dark:bg-gray-50">
          <div className="grid grid-cols-6 gap-4 col-span-full lg:col-span-6">

            {/* Platform */}
            <div className="col-span-full sm:col-span-3">
              <label htmlFor="platform" className="text-sm">Platform</label>
              <input
                id="platform"
                type="text"
                defaultValue={platform_name}
                name="platform"
                placeholder="Enter Platform Name"
                className="w-full rounded-md border p-2 focus:ring focus:ring-opacity-75"
              />
            </div>

            {/* Owner */}
            <div className="col-span-full sm:col-span-3">
              <label htmlFor="owner" className="text-sm">Owner</label>
              <input
                id="owner"
                name="owner"
                defaultValue={platform_owner}
                type="text"
                placeholder="Enter Owner Name"
                className="w-full rounded-md border p-2 focus:ring focus:ring-opacity-75"
              />
            </div>

            {/* Email */}
            <div className="col-span-full sm:col-span-3">
              <label htmlFor="email" className="text-sm">Email</label>
              <input
                id="email"
                name="email"
                defaultValue={platform_email}
                type="email"
                placeholder="Enter Email Address"
                className="w-full rounded-md border p-2 focus:ring focus:ring-opacity-75"
              />
            </div>

            {/* Password */}
            <div className="col-span-full sm:col-span-3">
              <label htmlFor="password" className="text-sm">Password</label>
              <input
                id="password"
                name="password"
                defaultValue={platform_password}
                type="text"
                placeholder="Enter Password"
                className="w-full rounded-md border p-2 focus:ring focus:ring-opacity-75"
              />
            </div>

            {/* Submit */}
            <div className="col-span-full">
              {loading ? (
                <div className="fixed inset-0 flex items-center justify-center bg-white bg-opacity-75 z-50">
                  <span className="loading loading-spinner loading-lg"></span>
                </div>
              ) : (
                <button
                  className="btn btn-info border-2 w-full border-blue-800"
                  type="submit"
                >
                  Update Credentials
                </button>
              )}
            </div>
          </div>
        </fieldset>
      </form>
    </section>
  );
};

export default Update;
