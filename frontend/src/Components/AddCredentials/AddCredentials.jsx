import { useContext, useState } from "react";
import toast from "react-hot-toast";
import { AuthContext } from "../../Provider/AuthProvider";

const AddCredentials = () => {
  const { user } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);

  const handleAddCraft = async (e) => {
    e.preventDefault();
    setLoading(true);

    const form = new FormData(e.currentTarget);
    const platform_name = form.get("platform");
    const platform_owner = form.get("owner");
    const platform_email = form.get("email");
    const platform_password = form.get("password");
    const user_email = user.email;
    const user_name = user.displayName;

    if (!platform_name || !platform_owner || !platform_email || !platform_password) {
      toast.error("All fields are required!");
      setLoading(false);
      return;
    }

    const savedPlatform = {
      user_name,
      user_email,
      platform_name,
      platform_owner,
      platform_email,
      platform_password,
    };

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/saveCredentials`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("access-token")}`,
        },
        body: JSON.stringify(savedPlatform),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      const data = await response.json();
      console.log("Response Data:", data);

      if (data.insertedId) {
        toast.success("Your credentials have been added successfully!");
        e.target.reset();
      }
    } catch (error) {
      console.error("API Error:", error);
      toast.error("Failed to save credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="p-6">
      <form
        onSubmit={handleAddCraft}
        noValidate
        className="container flex flex-col mx-auto space-y-12"
      >
        <fieldset className="grid grid-cols-4 gap-6 p-6 rounded-md shadow-sm">
          <div className="grid grid-cols-6 gap-4 col-span-full lg:col-span-6">
            <div className="col-span-full sm:col-span-3">
              <label htmlFor="platform" className="text-sm">Platform</label>
              <input
                id="platform"
                type="text"
                name="platform"
                placeholder="Enter Platform Name"
                className="w-full rounded-md focus:ring focus:ring-opacity-75 focus:dark:ring-violet-600 text-black p-2"
              />
            </div>
            <div className="col-span-full sm:col-span-3">
              <label htmlFor="owner" className="text-sm">Owner</label>
              <input
                id="owner"
                name="owner"
                type="text"
                placeholder="Enter the owner Name"
                className="w-full rounded-md focus:ring focus:ring-opacity-75 focus:dark:ring-violet-600 text-black p-2"
              />
            </div>
            <div className="col-span-full sm:col-span-3">
              <label htmlFor="email" className="text-sm">Email</label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="Enter email address"
                className="w-full rounded-md focus:ring focus:ring-opacity-75 focus:dark:ring-violet-600 text-black p-2"
              />
            </div>
            <div className="col-span-full sm:col-span-3">
              <label htmlFor="password" className="text-sm">Password</label>
              <input
                id="password"
                name="password"
                type="text"
                placeholder="Enter password"
                className="w-full rounded-md focus:ring focus:ring-opacity-75 focus:dark:ring-violet-600 text-black p-2"
              />
            </div>
            <div className="col-span-full">
              <button
                className="btn btn-info border-2 w-full border-red-800"
                type="submit"
                disabled={loading}
              >
                {loading ? (
                  <span className="loading loading-spinner loading-lg"></span>
                ) : (
                  "Save Credentials"
                )}
              </button>
            </div>
          </div>
        </fieldset>
      </form>
    </section>
  );
};

export default AddCredentials;
