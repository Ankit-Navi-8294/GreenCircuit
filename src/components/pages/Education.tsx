import Image from "next/image";
import Link from "next/link";
import React from "react";
import { blogs } from "@/data/blogs";

const Education: React.FC = () => {
  return (
    <div className="section container">
      <h2 className="text-3xl font-bold mb-12">E-Waste Education</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-8">
        {blogs.map((blog, index) => (
          <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden hover:shadow-lg transition-shadow flex flex-col">
            <div className="w-full h-48 relative">
              <Image
                src={blog.image}
                alt={`Image for ${blog.title}`}
                fill
                className="object-cover"
              />
            </div>
            <div className="p-5 flex flex-col flex-grow">
              <h3 className="text-lg font-bold mb-3 text-gray-800 line-clamp-2">{blog.title}</h3>
              <div className="mt-auto">
                <Link
                  href={`/education/${blog.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center text-emerald-600 font-semibold hover:text-emerald-700 hover:underline transition-colors"
                >
                  Read More &rarr;
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Education;
